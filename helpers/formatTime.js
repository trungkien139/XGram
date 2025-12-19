import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/vi'; // Import ngôn ngữ Việt

dayjs.extend(relativeTime);
dayjs.locale('vi'); // Thiết lập ngôn ngữ mặc định

export const formatRelativeTime = (timestamp) => {
    if (!timestamp) return '';
    // Chuyển đổi Supabase timestamp thành đối tượng Dayjs
    return dayjs(timestamp).fromNow();
};