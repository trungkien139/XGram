import { Stack } from 'expo-router';
import { theme } from '../../../constants/theme';
import { hp } from '../../../helpers/common';

const ChatLayout = () => {
  return (
    <Stack>
      <Stack.Screen
        name="chatsList"
        options={{
          headerShown: false,
        }}
      />

      {/* Màn hình Chat Room */}
      <Stack.Screen
        name="chatRoom"
        options={
            {

          headerTitle: 'Chat',
          headerStyle: {
            backgroundColor: 'white',
          },
          headerTintColor: theme.colors.text,
          headerBackTitleVisible: false,
          presentation: 'modal'
        }
    }
      />
    </Stack>

  );
};

export default ChatLayout;