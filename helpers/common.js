import { Dimensions } from "react-native";
import { router } from 'expo-router';

const {width: deviceWidth, height: deviceHeight} = Dimensions.get('window');

export const hp = percentage => {
    return (percentage*deviceHeight) / 100;
}

export const wp = percentage => {
    return (percentage*deviceWidth) /100
}

export const stripHtmlTags = (html) => {
    return html.replace(/<[^>]*>?/gm, '');
}
/**
 * Điều hướng đến màn hình Profile của người dùng cụ thể.
 * @param {string} userId - ID của người dùng cần xem Profile.
 */
export const navigateToUserProfile = (userId) => {
    if (!userId) {
        console.error("Không có User ID để điều hướng.");
        return;
    }
    // Giả định route Profile của bạn là 'profile' (ví dụ: app/profile.jsx)
    router.push({
        pathname: 'profile',
        params: { userid: userId }
    });
};