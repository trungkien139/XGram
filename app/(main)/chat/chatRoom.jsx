import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { supabase } from '../../../lib/supabase';
import ScreenWrapper from '../../../components/ScreenWrapper';
import { hp, wp } from '../../../helpers/common';
import { theme } from '../../../constants/theme';
import Icon from '../../../assets/icons';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import Loading from '../../../components/Loading';
import { fetchMessages, sendMessage, createConversation } from '../../../lib/chatService';


const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const ChatRoom = () => {
    const { user } = useAuth();
    const router = useRouter();
    const { conversationId: conversationIdParam, otherUserId, username, image } = useLocalSearchParams(); // Lấy thêm image để hiển thị Avatar nếu cần


    const [conversationId, setConversationId] = useState(conversationIdParam ? parseInt(conversationIdParam) : null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const flatListRef = useRef(null);

    useEffect(() => {
        if (!conversationId && otherUserId) {
            findOrCreateConversation();
        } else if (conversationId) {
            getMessages();
        }
    }, [conversationId, otherUserId]);

    const findOrCreateConversation = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('conversation_participants')
            .select('conversation_id')
            .eq('user_id', user.id);

        if (data) {
            const myConversationIds = data.map(c => c.conversation_id);
            if (myConversationIds.length > 0) {
                const { data: common, error: commonError } = await supabase
                    .from('conversation_participants')
                    .select('conversation_id')
                    .eq('user_id', otherUserId)
                    .in('conversation_id', myConversationIds)
                    .single(); 

                if (common) {
                    setConversationId(common.conversation_id);
                    return;
                }
            }
        }
        setLoading(false);
    };

    const getMessages = async () => {
        if (!conversationId) return;
        if(messages.length === 0) setLoading(true);

        let res = await fetchMessages(conversationId);
        if (res.success) {
            setMessages(res.data);
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
        }
        setLoading(false);
    };

    const handleSendMessage = async () => {
        const messageContent = newMessage.trim();
        if (messageContent === '') return;

        setNewMessage('');

        let currentConversationId = conversationId;
        if (!currentConversationId) {

            const res = await createConversation([user.id, otherUserId]); // Giả sử hàm này trả về { success, data: conversationId }

            if (res.success) {
                currentConversationId = res.data;
                setConversationId(currentConversationId);
            } else {
                Alert.alert("Lỗi", "Không thể khởi tạo cuộc trò chuyện");
                return;
            }
        }

        const messageData = {
            conversationId: currentConversationId,
            senderId: user.id,
            receiverId: otherUserId,
            content: messageContent,
        };

        const tempMessage = {
            // tạo ra 1 id tạm thời
            id: Date.now(),
            ...messageData,
            senderid: user.id,
            created_at: new Date().toISOString(),
            isSending: true,
        };
        // render tin nhắn giả
        setMessages(prev => [...prev, tempMessage]);
        // cuộn màn hình xuống dưới cùng
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

        // Gửi tin nhắn thật
        let res = await sendMessage(messageData);

        if (res.success) {
            setMessages(prev => prev.map(msg =>
                // tìm trong ds, xem tin nhắn nào trùng id với tin nhắn , thay id giả bằng id thật
                msg.id === tempMessage.id ? { ...msg, isSending: false, id: res.data?.id || tempMessage.id } : msg
            ));
        } else {
            Alert.alert('Gửi lỗi', res.error || 'Không thể gửi tin nhắn.');
        }
    };


    const handleIncomingMessage = (payload) => {
        if (payload.eventType === 'INSERT' && payload.new.id) {
            const incomingMessage = payload.new;
            if (incomingMessage.conversationid === conversationId) {
                setMessages(prev => {
                    const exists = prev.some(msg => msg.id === incomingMessage.id);
                    if (!exists) return [...prev, incomingMessage];
                    return prev;
                });
                setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
            }
        }
    };

    useEffect(() => {
        if (!conversationId) return;
        const messageChannel = supabase
            .channel(`conversation-${conversationId}`)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversationid=eq.${conversationId}` }, handleIncomingMessage)
            .subscribe();
        return () => supabase.removeChannel(messageChannel);
    }, [conversationId]);


    const renderItem = ({ item }) => {
        const isCurrentUser = item.senderid === user.id || item.senderId === user.id;
        return <MessageBubble message={item} isMe={isCurrentUser} />;
    };

    return (
        <ScreenWrapper bg="white">
            <Stack.Screen
                options={{
                    title: username || 'Chat',
                    headerShadowVisible: false
                }}
            />

            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined} // Android thường tự xử lý tốt hơn với undefined hoặc height
                keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
            >
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listStyle}
                    keyExtractor={item => item.id.toString()}
                    renderItem={renderItem}
                    onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                />

                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder="Nhập tin nhắn..."
                        value={newMessage}
                        onChangeText={setNewMessage}
                        multiline={true}
                        placeholderTextColor={theme.colors.gray}
                    />
                    <Pressable
                        onPress={handleSendMessage}
                        style={[styles.sendButton, {opacity: newMessage.trim() === '' ? 0.5 : 1}]}
                        disabled={newMessage.trim() === ''}
                    >
                        <Icon name="send" size={hp(3)} strokeWidth={2} color="white" />
                    </Pressable>
                </View>
            </KeyboardAvoidingView>
        </ScreenWrapper>
    );
};

const MessageBubble = ({ message, isMe }) => {
    return (
        <View style={[styles.bubbleContainer, isMe ? styles.myContainer : styles.otherContainer]}>
            <View style={[styles.bubble, isMe ? styles.myBubble : styles.otherBubble]}>
                <Text style={isMe ? styles.myText : styles.otherText}>{message.content}</Text>
                <Text style={isMe ? styles.myTime : styles.otherTime}>{formatTime(message.created_at)}</Text>
            </View>
        </View>
    );
};

export default ChatRoom;

const styles = StyleSheet.create({
    container: { flex: 1 },
    listStyle: { paddingTop: 10, paddingHorizontal: wp(4), paddingBottom: 10 },
    bubbleContainer: { flexDirection: 'row', marginVertical: 4 },
    myContainer: { justifyContent: 'flex-end' },
    otherContainer: { justifyContent: 'flex-start' },
    bubble: { maxWidth: '80%', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 15, flexDirection: 'row', alignItems: 'flex-end' },
    myBubble: { backgroundColor: theme.colors.roseLight, borderTopRightRadius: 2 },
    otherBubble: { backgroundColor: theme.colors.lightGray, borderTopLeftRadius: 2 },
    myText: { color: 'white', fontSize: hp(1.8), marginRight: 8 },
    otherText: { color: theme.colors.text, fontSize: hp(1.8), marginRight: 8 },
    myTime: { fontSize: hp(1.2), color: 'rgba(255, 255, 255, 0.7)' },
    otherTime: { fontSize: hp(1.2), color: theme.colors.gray },
    inputContainer: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: wp(4), paddingVertical: 10, backgroundColor: 'white', borderTopWidth: 1, borderTopColor: theme.colors.lightGray },
    input: { flex: 1, maxHeight: hp(15), minHeight: hp(5.5), paddingHorizontal: 15, paddingTop: 10, paddingBottom: 10, fontSize: hp(1.8), backgroundColor: theme.colors.lightGray, borderRadius: 25, marginRight: 10, color: theme.colors.text },
    sendButton: { height: hp(5.5), width: hp(5.5), borderRadius: hp(5.5) / 2, backgroundColor: theme.colors.roseLight, justifyContent: 'center', alignItems: 'center' }
});