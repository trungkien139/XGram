import { supabase } from "./supabase";

// 1. Hàm tạo cuộc trò chuyện
export const createConversation = async (participantIds) => {
    try {
        const validParticipantIds = participantIds.filter(id => id !== undefined && id !== null);
        if (validParticipantIds.length < 2) return { success: false, error: "Thiếu người tham gia" };

        const { data: conversation, error: convError } = await supabase
            .from('conversations')
            .insert({})
            .select()
            .single();

        if (convError) return { success: false, error: convError.message };

        const participantsData = validParticipantIds.map(userId => ({
            conversationid: conversation.id, // Viết liền thường
            userid: userId                   // Viết liền thường
        }));

        const { error: partError } = await supabase
            .from('conversation_participants')
            .insert(participantsData);

        if (partError) return { success: false, error: partError.message };

        return { success: true, data: conversation.id };

    } catch (error) {
        console.error('createConversation error:', error);
        return { success: false, error: error.message };
    }
};

// 2. Hàm gửi tin nhắn (SỬA LỖI TẠI ĐÂY)
export const sendMessage = async (messageData) => {
    try {
        const { conversationId, senderId, content } = messageData;

        // Console log để debug xem dữ liệu đầu vào có đúng không
        // console.log("Sending message:", messageData);

        const { data, error } = await supabase
            .from('messages')
            .insert({
                // CHÚ Ý: Key bên trái phải khớp 100% tên cột trong Supabase
                conversationid: conversationId,
                senderid: senderId,
                content: content
            })
            .select()
            .single();

        if (error) {
            console.error('Message error: ', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };

    } catch (error) {
        console.error('sendMessage error: ', error);
        return { success: false, error: error.message };
    }
}

// 3. Hàm lấy tin nhắn (SỬA LỖI TẠI ĐÂY)
export const fetchMessages = async (conversationId) => {
    try {
        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .eq('conversationid', conversationId) // Khớp tên cột conversationid
            .order('created_at', { ascending: true });

        if (error) {
            console.error('fetchMessages error: ', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };

    } catch (error) {
        console.error('fetchMessages error: ', error);
        return { success: false, error: error.message };
    }
}

// 4. Hàm lấy danh sách cuộc trò chuyện
export const fetchConversations = async (userId) => {
    try {
        // Lấy list ID
        const { data: myConvs, error: myConvsError } = await supabase
            .from('conversation_participants')
            .select('conversationid') // Sửa thành conversationid
            .eq('userid', userId);    // Sửa thành userid

        if (myConvsError || !myConvs) return { success: false, error: myConvsError?.message };

        const conversationIds = myConvs.map(c => c.conversationid); // Sửa key
        if (conversationIds.length === 0) return { success: true, data: [] };

        // Lấy thông tin user khác
        const { data: others, error: othersError } = await supabase
            .from('conversation_participants')
            .select(`
                conversationid,
                user:users (id, name, image)
            `)
            .in('conversationid', conversationIds) // Sửa key
            .neq('userid', userId)                 // Sửa key
            .order('conversationid', { ascending: false });

        if (othersError) return { success: false, error: othersError.message };

        const uniqueConversations = [];
        const userSet = new Set();

        await Promise.all(others.map(async (item) => {
            if (item.user && !userSet.has(item.user.id)) {
                userSet.add(item.user.id);

                // Lấy tin nhắn cuối
                const { data: lastMsg } = await supabase
                    .from('messages')
                    .select('content, created_at, senderid')
                    .eq('conversationid', item.conversationid) // Sửa key
                    .order('created_at', { ascending: false })
                    .limit(1)
                    .single();

                uniqueConversations.push({
                    id: item.conversationid, // Sửa key
                    otherUser: item.user,
                    lastMessage: lastMsg || null
                });
            }
        }));

        return { success: true, data: uniqueConversations };

    } catch (error) {
        console.error('fetchConversations error:', error);
        return { success: false, error: error.message };
    }
}

// 5. Hàm xóa
export const deleteConversation = async (conversationId) => {
    try {
        const { error } = await supabase
            .from('conversations')
            .delete()
            .eq('id', conversationId);
        if (error) return { success: false, error: error.message };
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
}