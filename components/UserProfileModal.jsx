import React from 'react';
import { Modal, View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router'; // Import useRouter
import Avatar from './Avatar'; // Dùng component Avatar cơ bản
import Icon from '../assets/icons'; // Giả định icon đã có
import { hp, wp } from '../helpers/common';
import { theme } from '../constants/theme';

const UserProfileModal = ({ visible, onClose, userProfile }) => {
    const router = useRouter();

    // Không hiển thị modal nếu không có thông tin người dùng
    if (!userProfile || !userProfile.id) return null;

    // Hàm chuyển hướng đến Profile đầy đủ
    const navigateToFullProfile = () => {
        onClose(); // Đóng modal trước
        // Chuyển hướng đến màn hình profile với userId của người đó
        router.push({ pathname: 'profile', params: { userId: userProfile.id } });
    };

    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            {/* Vùng ngoài modal, nhấn vào để đóng */}
            <Pressable style={styles.centeredView} onPress={onClose}>

                {/* Vùng nội dung modal (Ngăn chặn việc đóng khi chạm vào bên trong) */}
                <Pressable style={styles.modalView} onPress={(e) => e.stopPropagation()}>

                    {/* Nút đóng (X) */}
                    <Pressable onPress={onClose} style={styles.closeButton}>
                        <Icon name="close" size={hp(3)} strokeWidth={2.5} color={theme.colors.gray} />
                    </Pressable>

                    {/* Avatar */}
                    <Avatar
                        uri={userProfile.image}
                        size={hp(10)}
                        rounded={theme.radius.full}
                        style={styles.avatar}
                    />

                    {/* Tên */}
                    <Text style={styles.userName}>{userProfile.name || 'Người dùng LinkUp'}</Text>

                    {/* Email */}
                    {userProfile.email && (
                        <View style={styles.infoRow}>
                            <Icon name="mail" size={hp(2)} strokeWidth={1.5} color={theme.colors.text} />
                            <Text style={styles.infoText}>{userProfile.email}</Text>
                        </View>
                    )}

                    {/* Nút Xem Hồ Sơ Đầy Đủ */}
                    <Pressable onPress={navigateToFullProfile} style={styles.profileButton}>
                        <Text style={styles.profileButtonText}>Xem Hồ Sơ Đầy Đủ</Text>
                    </Pressable>

                </Pressable>
            </Pressable>
        </Modal>
    );
};

const styles = StyleSheet.create({
    centeredView: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)', // Nền tối
    },
    modalView: {
        width: wp(80),
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 35,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    closeButton: {
        position: 'absolute',
        top: 10,
        right: 15,
        padding: 5,
        zIndex: 10,
    },
    avatar: {
        marginBottom: 15,
        borderWidth: 2,
        borderColor: theme.colors.lightGray
    },
    userName: {
        fontSize: hp(2.5),
        fontWeight: theme.fonts.bold,
        marginBottom: 10,
        color: theme.colors.text
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 5,
    },
    infoText: {
        fontSize: hp(1.8),
        color: theme.colors.gray,
        marginLeft: 8,
    },
    profileButton: {
        marginTop: 20,
        backgroundColor: theme.colors.roseLight, // Thay màu cho nút chính
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 25,
    },
    profileButtonText: {
        color: 'white',
        fontWeight: theme.fonts.medium,
        fontSize: hp(1.7)
    }
});

export default UserProfileModal;