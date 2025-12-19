import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
  TouchableOpacity
} from 'react-native'
import React, { useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { useRouter, useLocalSearchParams } from 'expo-router'
import ScreenWrapper from '../../components/ScreenWrapper'
import Header from '../../components/Header'
import { hp, wp } from '../../helpers/common'
import Icon from '../../assets/icons'
import { theme } from '../../constants/theme'
import { supabase } from '../../lib/supabase'
import Avatar from '../../components/Avatar'
import { fetchPosts } from '../../services/postService'
import PostCard from '../../components/PostCard'
import Loading from '../../components/Loading'
import { getUserData } from '../../services/userService'

let limit = 0

const Profile = () => {
  const { user: currentUser, setAuth } = useAuth()
  const router = useRouter()
  const params = useLocalSearchParams()

  // 👉 nếu có userId => xem user khác
  const targetUserId = params.userId
  const isMyProfile = !targetUserId

  const [profileData, setProfileData] = useState(null)
  const [posts, setPosts] = useState([])
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(true)

  // ===== LOGOUT =====
  const handleLogout = () => {
    Alert.alert('Xác Nhận', 'Bạn muốn đăng xuất ?', [
      { text: 'Từ chối', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: async () => {
          setAuth(null)
          await supabase.auth.signOut()
        }
      }
    ])
  }

  // ===== LOAD PROFILE DATA (KEY FIX) =====
  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true)

      // 🔥 MY PROFILE → DÙNG CONTEXT
      if (isMyProfile) {
        setProfileData(currentUser)
        setLoading(false)
        return
      }

      // 👤 USER KHÁC → FETCH DB
      const res = await getUserData(targetUserId)
      if (res.success) setProfileData(res.data)

      setLoading(false)
    }

    loadProfile()
  }, [currentUser, targetUserId])

  // ===== LOAD POSTS =====
  const getPosts = async () => {
    if (!hasMore) return

    limit += 10
    const res = await fetchPosts(limit, targetUserId || currentUser.id)

    if (res.success) {
      if (res.data.length === posts.length) setHasMore(false)
      setPosts(res.data)
    }
  }

  if (loading || !profileData) {
    return (
      <ScreenWrapper bg="white">
        <ActivityIndicator
          size="large"
          color={theme.colors.roseLight}
          style={{ flex: 1 }}
        />
      </ScreenWrapper>
    )
  }

  return (
    <ScreenWrapper bg="white">
      <FlatList
        data={posts}
        ListHeaderComponent={
          <UserHeader
            profileData={profileData}
            isMyProfile={isMyProfile}
            router={router}
            handleLogout={handleLogout}
          />
        }
        ListHeaderComponentStyle={{ marginBottom: 30 }}
        contentContainerStyle={styles.listStyle}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => (
          <PostCard item={item} currentUser={currentUser} router={router} />
        )}
        onEndReached={getPosts}
        onEndReachedThreshold={0}
        ListFooterComponent={
          hasMore ? (
            <Loading />
          ) : (
            <Text style={styles.noPosts}>Hết bài đăng</Text>
          )
        }
      />
    </ScreenWrapper>
  )
}

export default Profile

// ================= USER HEADER =================

const UserHeader = ({ profileData, isMyProfile, router, handleLogout }) => {
  const handleChat = () => {
    if (isMyProfile) return

    router.push({
      pathname: '/chat/chatRoom',
      params: {
        otherUserId: profileData.id,
        username: profileData.name,
        image: profileData.image
      }
    })
  }

  return (
    <View style={{ paddingHorizontal: wp(4) }}>
      {/* TOP BAR */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Header title="" />

        {isMyProfile && (
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Icon name="logout" color={theme.colors.rose} />
          </TouchableOpacity>
        )}
      </View>

      {/* AVATAR */}
      <View style={styles.avatarContainer}>
        <Avatar
          uri={profileData.image}
          size={hp(12)}
          rounded={theme.radius.xxl * 1.4}
        />

        {isMyProfile && (
          <Pressable
            style={styles.editIcon}
            onPress={() => router.push('editProfile')}
          >
            <Icon name="edit" size={20} strokeWidth={2.5} />
          </Pressable>
        )}
      </View>

      {/* INFO */}
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Text style={styles.userName}>{profileData.name}</Text>
        <Text style={styles.infoText}>
          {profileData.address || 'Chưa cập nhật địa chỉ'}
        </Text>
      </View>

      <View style={{ alignItems: 'center', gap: 10, marginTop: 10 }}>
        <TouchableOpacity
          style={styles.info}
          onPress={handleChat}
          disabled={isMyProfile}
        >
          <Icon
            name="mail"
            size={20}
            color={
              isMyProfile ? theme.colors.textLight : theme.colors.rose
            }
          />
          <Text style={styles.infoText}>{profileData.email}</Text>
        </TouchableOpacity>

        {profileData.bio && (
          <Text style={styles.infoText}>{profileData.bio}</Text>
        )}
      </View>
    </View>
  )
}

// ================= STYLES =================

const styles = StyleSheet.create({
  listStyle: {
    paddingBottom: 30
  },
  noPosts: {
    textAlign: 'center',
    color: theme.colors.textLight,
    marginVertical: 30
  },
  logoutButton: {
    padding: 8,
    borderRadius: theme.radius.sm,
    backgroundColor: '#fee2e2'
  },
  avatarContainer: {
    alignSelf: 'center',
    marginVertical: 20
  },
  editIcon: {
    position: 'absolute',
    bottom: 0,
    right: -12,
    padding: 7,
    borderRadius: 30,
    backgroundColor: 'white',
    elevation: 6
  },
  userName: {
    fontSize: hp(3),
    fontWeight: '600',
    color: theme.colors.textDark
  },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  infoText: {
    fontSize: hp(1.6),
    color: theme.colors.textLight
  }
})