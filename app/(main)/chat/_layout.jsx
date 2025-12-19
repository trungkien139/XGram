import { Stack } from 'expo-router';
import { theme } from '../../../constants/theme';
import { hp } from '../../../helpers/common';

const ChatLayout = () => {
  return (
    // CHỈ CÓ MỘT COMPONENT <Stack> ĐƯỢC TRẢ VỀ
    <Stack>
      <Stack.Screen
        name="chatsList"
        options={{
          headerShown: false, // Vì bạn đã tự tạo header trong chatsList.jsx
        }}
      />

      {/* Màn hình Chat Room */}
      <Stack.Screen
        name="chatRoom"
        options={{
          // Mặc định cho màn hình chat, tiêu đề sẽ được thiết lập bằng router.setOptions
          headerTitle: 'Chat',
          headerStyle: {
            backgroundColor: 'white',
          },
          headerTintColor: theme.colors.text,
          headerBackTitleVisible: false,
          presentation: 'modal' // Hoặc 'card' tùy theo sở thích
        }}
      />

      {/* THÊM MÀN HÌNH 'newChat' VÀO STACK HIỆN CÓ */}
      <Stack.Screen
        name="newChat"
        options={{
            headerTitle: 'New Message',
            headerTintColor: theme.colors.text,
            headerBackTitleVisible: false,
        }}
      />
    </Stack>
    // Đã xóa tất cả code và comment thừa bên ngoài <Stack>
  );
};

export default ChatLayout;