import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import ScreenWrapper from '../../../components/ScreenWrapper';
import { hp, wp } from '../../../helpers/common';
import { theme } from '../../../constants/theme';
import Icon from '../../../assets/icons';
import Avatar from '../../../components/Avatar';
import Loading from '../../../components/Loading';
import { useAuth } from '../../../contexts/AuthContext';
import { supabase } from '../../../lib/supabase';
// Import các hàm từ ChatService
import { fetchConversations, deleteConversation } from '../../../lib/chatService';


const formatTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const ChatsList = () => {
    const { user } = useAuth();
    const router = useRouter();

    const [conversations, setConversations] = useState([]);
    const [loading, setLoading] = useState(true);

    const getConversations = async () => {
        if (!user?.id) return;

        if (conversations.length === 0) setLoading(true);

        let res = await fetchConversations(user.id);
        if (res.success) {
            setConversations(res.data);
        } else {
            console.log('Error fetching chats:', res.error);
        }
        setLoading(false);
    };

    const handleNewMessage = (payload) => {
        if (payload.eventType === 'INSERT' && payload.new.id) {
            getConversations();
        }
    };

    useEffect(() => {
        getConversations();

        let chatChannel = supabase
            .channel('public:messages')
            .on('postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'messages',
                },
                handleNewMessage)
            .subscribe();

        return () => {
            supabase.removeChannel(chatChannel);
        };
    }, [user?.id]);

    const handleDeleteConversation = (conversationId) => {
            Alert.alert(
                "Xóa cuộc trò chuyện",
                "Bạn có chắc chắn muốn xóa cuộc trò chuyện này không? Hành động này không thể hoàn tác.",
                [
                    { text: "Hủy", style: "cancel" },
                    {
                        text: "Xóa",
                        style: "destructive",
                        onPress: async () => {
                            let res = await deleteConversation(conversationId);
                            if (res.success) {
                                setConversations(prev => prev.filter(c => c.id !== conversationId));
                            } else {
                                Alert.alert("Lỗi", "Không thể xóa cuộc trò chuyện này.");
                            }
                        }
                    }
                ]
            );
        };


    const renderItem = ({ item }) => {
        if (!item || !item.otherUser) return null;

        const isLastMessageMine = item.lastMessage?.senderid == user?.id;

        return (

            <Pressable
                onPress={() => router.push({
                    pathname: '/chat/chatRoom',
                    params: {
                        conversationId: item.id,
                        otherUserId: item.otherUser.id,
                        username: item.otherUser.name,
                        image: item.otherUser.image
                    }
                })}
                onLongPress={() => handleDeleteConversation(item.id)}
                style={({ pressed }) => [
                    styles.chatItem,
                    { opacity: pressed ? 0.5 : 1, backgroundColor: 'white' }
                ]}
            >
                <Avatar
                    uri={item.otherUser?.image}
                    size={hp(6)}
                    rounded={theme.radius.full}
                />


                <View style={styles.textContainer}>

                    <View style={styles.headerRow}>
                        <Text style={styles.username}>{item.otherUser?.name || 'Người dùng'}</Text>
                        <Text style={styles.timestamp}>
                            {formatTime(item.lastMessage?.created_at)}
                        </Text>
                    </View>


                    <Text
                        style={[
                            styles.lastMessage,
                            { fontWeight: item.lastMessage ? 'normal' : '300' }
                        ]}
                        numberOfLines={1}
                    >
                        {item.lastMessage
                            ? (isLastMessageMine ? "Bạn: " : "") + item.lastMessage.content
                            : "Bắt đầu cuộc trò chuyện..."}
                    </Text>
                </View>
            </Pressable>
        )
    }

    // Hiển thị loading khi chưa có dữ liệu
    if (loading && conversations.length === 0) {
        return (
            <ScreenWrapper bg="white">
                <Loading />
            </ScreenWrapper>
        )
    }

    return (
        <ScreenWrapper bg="white">
            <View style={styles.header}>
                <Pressable onPress={() => router.back()}>
                                        <Icon name="arrowLeft" size={hp(3.2)} strokeWidth={2} color={theme.colors.text} />
                                    </Pressable>
                <Text style={styles.title}>Chats</Text>

            </View>

            <FlatList
                data={conversations}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listStyle}

                keyExtractor={item => item?.id ? item.id.toString() : Math.random().toString()}
                renderItem={renderItem}
                ListEmptyComponent={
                    !loading && (
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>Bạn chưa có cuộc trò chuyện nào.</Text>
                        </View>
                    )
                }
            />
        </ScreenWrapper>
    );
};

export default ChatsList;

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        marginHorizontal: wp(4),
        marginBottom: 10,
    },
    title: {
        color: theme.colors.text,
        fontSize: hp(3.8),
        fontWeight: theme.fonts.bold
    },
    listStyle: {
        paddingTop: 10,
        paddingBottom: 20,
    },
    chatItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: wp(4),
        paddingVertical: 12,
        borderBottomWidth: 0.5,
        borderBottomColor: theme.colors.lightgray,
        gap: 12,
    },
    textContainer: {
        flex: 1,
        justifyContent: 'center',
        gap: 4,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    username: {
        fontSize: hp(2),
        fontWeight: '600',
        color: theme.colors.text
    },
    timestamp: {
        fontSize: hp(2),
        color: theme.colors.black,
    },
    lastMessage: {
        fontSize: hp(1.7),
        color: theme.colors.black,
    },
    emptyContainer: {
        marginTop: hp(20),
        alignItems: 'center',
    },
    emptyText: {
        fontSize: hp(2),
        color: theme.colors.gray,
    }
});