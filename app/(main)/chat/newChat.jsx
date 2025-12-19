// File: $app/(main)/(chat)/newChat.jsx

import React, { useState } from 'react';
import { View, Text, TextInput, FlatList, Pressable, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '../../../components/ScreenWrapper';
import { useAuth } from '../../../contexts/AuthContext';
import { findOrCreateConversation } from '../../../lib/chatService';
import { searchUsers } from '../../../services/userService'; // *** GIẢ ĐỊNH SERVICE NÀY TỒN TẠI ***
import { hp, wp } from '../../../helpers/common';
import { theme } from '../../../constants/theme';
import Avatar from '../../../components/Avatar';

const NewChat = () => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const router = useRouter();
    const { user } = useAuth();

    const handleSearch = async (text) => {
        setQuery(text);
        if (text.length > 2) {
            setSearching(true);
            const res = await searchUsers(text);
            if (res.success) {
                // Lọc user hiện tại
                setResults(res.data.filter(u => u.id !== user.id));
            } else {
                setResults([]);
            }
            setSearching(false);
        } else {
            setResults([]);
        }
    };

    const startChat = async (otherUser) => {
        if (otherUser.id === user.id) return;

        // Dùng hàm đã xây dựng để tìm hoặc tạo cuộc trò chuyện
        const res = await findOrCreateConversation(user.id, otherUser.id);

        if (res.success && res.conversationId) {
            // Điều hướng đến phòng chat
            router.replace({ // Dùng replace để người dùng không quay lại màn hình tìm kiếm
                pathname: '(chat)/chatRoom',
                params: {
                    conversationId: res.conversationId,
                    otherUserId: otherUser.id,
                    username: otherUser.name
                }
            });
        } else {
            Alert.alert('Lỗi', res.error || 'Không thể bắt đầu chat.');
        }
    };

    const renderItem = ({ item }) => (
        <Pressable onPress={() => startChat(item)} style={styles.resultItem}>
            <Avatar
                uri={item?.image}
                size={hp(5.5)}
                rounded={theme.radius.full}
                style={styles.avatar}
            />
            <Text style={styles.username}>{item.name}</Text>
        </Pressable>
    );

    return (
        <ScreenWrapper bg="white">
            <View style={styles.container}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="Tìm kiếm bằng tên người dùng..."
                    value={query}
                    onChangeText={handleSearch}
                    placeholderTextColor={theme.colors.gray}
                />
                <FlatList
                    data={results}
                    keyExtractor={item => item.id}
                    renderItem={renderItem}
                    ListEmptyComponent={
                        !searching && query.length > 2 && (
                            <Text style={styles.emptyText}>Không tìm thấy người dùng.</Text>
                        )
                    }
                />
            </View>
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: wp(4),
        paddingTop: 10,
    },
    searchInput: {
        height: hp(5.5),
        borderRadius: theme.radius.sm,
        backgroundColor: theme.colors.lightGray,
        paddingHorizontal: 15,
        fontSize: hp(1.8),
        marginBottom: 15,
        color: theme.colors.text
    },
    resultItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: theme.colors.lightGray
    },
    avatar: {
        marginRight: 12,
        borderWidth: 0,
    },
    username: {
        fontSize: hp(2),
        fontWeight: theme.fonts.medium,
        color: theme.colors.text
    },
    emptyText: {
        textAlign: 'center',
        marginTop: hp(10),
        color: theme.colors.gray
    }
});

export default NewChat;