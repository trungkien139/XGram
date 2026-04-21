import { Alert, FlatList, Pressable, StyleSheet, RefreshControl, Text, View, Button } from 'react-native'
import React, { useEffect, useState, useCallback } from 'react' // SỬA: useCallBack thành useCallback
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import ScreenWrapper from '../../components/ScreenWrapper'
import { hp, wp } from '../../helpers/common'
import { theme } from '../../constants/theme'
import Icon from '../../assets/icons'
import { useRouter } from 'expo-router'
import Avatar from '../../components/Avatar'
import { fetchPosts } from '../../services/postService'
import PostCard from '../../components/PostCard'
import Loading from '../../components/Loading'
import { getUserData } from '../../services/userService'
import { useFocusEffect } from '@react-navigation/native';


var limit = 0;
const Home = () => {
    const { user, setAuth } = useAuth();
    const router = useRouter();

    const [posts, setPosts] = useState([]);
    const [hasMore, setHasMore] = useState(true);
    const [notificationCount, setNotificationCount] = useState(0);
    const [refreshing, setRefreshing] = useState(false); // STATE MỚI CHO REFRESH
    const [isProfileModalVisible, setProfileModalVisible] = useState(false); // STATE MỚI CHO MODAL



    const handlePostEvent = async (payload) => {
        if (payload.eventType == 'INSERT' && payload?.new?.id) {
            let newPost = { ...payload.new };
            let res = await getUserData(newPost.userId);
            newPost.postLikes = [];
            newPost.comments = [{ count: 0 }];
            newPost.user = res.success ? res.data : {};
            setPosts(prevPosts => {
                        // --- ĐOẠN FIX QUAN TRỌNG ---
                        // Kiểm tra xem bài viết này đã có trong danh sách chưa
                        const exists = prevPosts.find(post => post.id == newPost.id);

                        // Nếu đã tồn tại (do code đăng bài đã thêm vào trước đó), thì không thêm nữa
                        if (exists) return prevPosts;

                        // Nếu chưa có thì mới thêm vào đầu danh sách
                        return [newPost, ...prevPosts];
                        // ---------------------------
                    });
        }
        if (payload.eventType == 'DELETE' && payload.old.id) {
            setPosts(prevPosts => {
                let updatedPosts = prevPosts.filter(post => post.id != payload.old.id);
                return updatedPosts
            })
        }
        if (payload.eventType == 'UPDATE' && payload?.new?.id) {
            setPosts(prevPosts => {
                let updatedPosts = prevPosts.map(post => {
                    if (post.id == payload.new.id) {
                        post.body = payload.new.body;
                        post.file = payload.new.file;
                    }
                    return post;
                });
                return updatedPosts;
            })
        }
    }

    const handleNewNotification = async (payload) => {
        if (payload.eventType == 'INSERT' && payload.new.id) {
            setNotificationCount(prev => prev + 1);
        }
    }

    const getPosts = async (isRefreshing = false) => {
        if (!hasMore && !isRefreshing) return null;

        // Điều chỉnh logic giới hạn cho tải lại
        let currentLimit = isRefreshing ? 10 : limit + 10;
        limit = currentLimit;

        console.log('fetching post: ', limit);
        let res = await fetchPosts(limit);

        if (res.success) {
            if (res.data.length < limit) setHasMore(false);
            setPosts(res.data);
        }
    }

    // HÀM REFRESH MỚI (Dùng useCallback)
    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        setHasMore(true); // Reset hasMore khi refresh
        limit = 0; // Reset giới hạn
        await getPosts(true); // Gọi hàm tải với cờ 'isRefreshing'
        setRefreshing(false);
    }, []);


    useEffect(() => {
        let postChannel = supabase
            .channel('posts')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, handlePostEvent)
            .subscribe();
        getPosts(); // Tải bài đăng ban đầu
        let notificationChannel = supabase
            .channel('notifications')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `receiverId=eq.${user.id}` }, handleNewNotification)
            .subscribe();
        return () => {
            supabase.removeChannel(postChannel);
            supabase.removeChannel(notificationChannel);
        }
    }, [])
    useFocusEffect(
        useCallback(() => {
            // mỗi lần quay lại Home thì refresh
            setHasMore(true);
            limit = 0;
            getPosts(true);

            return () => {
                // cleanup nếu cần (ở đây để trống cũng OK)
            };
        }, [])
    );

    const onLogout = async () => {
        setAuth(null);
        const { error } = await supabase.auth.signOut();
        if (error) {
            Alert.alert('Sign out', "Error signing out!")
        }
    }



    return (
        <ScreenWrapper bg="white">
            <View style={styles.container}>
                {/* header */}
                <View style={styles.header}>
                    <Text style={styles.title}>XGram</Text>
                    <View style={styles.icons}>

                        {/* CHAT */}
                        <Pressable onPress={() => router.push('chat/chatsList')}>
                            <Icon
                                name="message"
                                size={hp(3.2)}
                                strokeWidth={2}
                                color={theme.colors.text}
                            />
                        </Pressable>

                        {/* NOTIFICATION */}
                        <Pressable onPress={() => {
                            setNotificationCount(0);
                            router.push('notifications');
                        }}>
                            <Icon
                                name="heart"
                                size={hp(3.2)}
                                strokeWidth={2}
                                color={theme.colors.text}
                            />
                            {notificationCount > 0 && (
                                <View style={styles.pill}>
                                    <Text style={styles.pillText}>{notificationCount}</Text>
                                </View>
                            )}
                        </Pressable>

                        {/* NEW POST */}
                        <Pressable onPress={() => router.push('newPost')}>
                            <Icon
                                name="plus"
                                size={hp(3.2)}
                                strokeWidth={2}
                                color={theme.colors.text}
                            />
                        </Pressable>

                        {/* PROFILE (THÊM LẠI) */}
                        <Pressable onPress={() => router.push('profile')}>
                            <Avatar
                                uri={user?.image}
                                size={hp(4.3)}
                                rounded={theme.radius.sm}
                                style={{ borderWidth: 2 }}
                            />
                        </Pressable>

                    </View>
                </View>
                {/* posts */}
                <FlatList
                    data={posts}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listStyle}
                    keyExtractor={item => item.id.toString()}
                    renderItem={({ item }) => <PostCard
                        item={item}
                        currentUser={user}
                        router={router}
                    />
                    }
                    onEndReached={() => {
                        getPosts();
                        console.log('got to the end');
                    }}
                    onEndReachedThreshold={0}

                    // THÊM REFRESH CONTROL VÀO ĐÂY
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor={theme.colors.text} // Màu spinner
                        />
                    }

                    ListFooterComponent={hasMore ? (
                        <View style={{ marginVertical: posts.length == 0 ? 200 : 30 }}>
                            <Loading />
                        </View>
                    ) : (
                        <View style={{ marginVertical: 30 }}>
                            <Text style={styles.noPosts}>no more posts</Text>
                        </View>
                    )}
                />

            </View>
            {/* <Button title="logout" onPress={onLogout} /> */}


        </ScreenWrapper>
    )
}

export default Home

const styles = StyleSheet.create({
    // ... (Styles giữ nguyên) ...
    pillText: {
        color: 'white',
        fontSize: hp(1.2),
        fontWeight: theme.fonts.bold
    },
    pill: {
        position: 'absolute',
        right: -10,
        top: -4,
        height: hp(2.2),
        width: hp(2.2),
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 20,
        backgroundColor: theme.colors.roseLight
    },
    noPosts: {
        fontSize: hp(2),
        textAlign: 'center',
        color: theme.colors.text
    },
    listStyle: {
        paddingTop: 20,
        paddingHorizontal: wp(4)
    },
    icons: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 18
    },
    avatarImage: {
        height: hp(4.3),
        width: hp(4.3),
        borderRadius: theme.radius.sm,
        borderColor: theme.colors.gray,
        borderCurve: 'continuous',
        borderWidth: 3
    },
    title: {
        color: theme.colors.text,
        fontSize: hp(3.2),
        fontWeight: theme.fonts.bold
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
        marginHorizontal: wp(4)
    },
    container: {
        flex: 1
    }
})