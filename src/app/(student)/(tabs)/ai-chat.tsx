import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Bot, Copy, RotateCcw, Send, Trash2 } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Card } from '../../../components/ui/Primitives';
import { AiChatApi } from '../../../services/api/studentAcademic.service';
import { prefsStorage } from '../../../services/storage/prefsStorage';
import { useAuthStore } from '../../../store/authStore';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { RADIUS, SPACING } from '../../../theme/tokens';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  content: string;
  createdAt: string;
  retryPrompt?: string;
}

export default function StudentAiChatScreen() {
  const { user } = useAuthStore();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { language, t } = useLanguage();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    if (!user?.id || !currentTenant?.schoolId) return;
    prefsStorage
      .getLocalAiChatHistory<ChatMessage>(user.id, currentTenant.schoolId)
      .then((saved) => setMessages(saved));
  }, [user?.id, currentTenant?.schoolId]);

  const persistMessages = (next: ChatMessage[]) => {
    setMessages(next);
    if (user?.id && currentTenant?.schoolId) {
      prefsStorage.saveLocalAiChatHistory(user.id, currentTenant.schoolId, next).catch(() => {});
    }
  };

  const sendPrompt = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    const nextWithUser = [...messages, userMsg];
    persistMessages(nextWithUser);
    setInput('');
    setSending(true);

    try {
      const res = await AiChatApi.ask(trimmed);
      const reply = String(
        res?.reply || res?.answer || res?.message || res?.response || JSON.stringify(res)
      );
      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: reply,
        createdAt: new Date().toISOString(),
      };
      persistMessages([...nextWithUser, aiMsg]);
    } catch (err) {
      const errMsg: ChatMessage = {
        id: `e-${Date.now()}`,
        role: 'error',
        content: extractApiErrorMessage(err),
        createdAt: new Date().toISOString(),
        retryPrompt: trimmed,
      };
      persistMessages([...nextWithUser, errMsg]);
    } finally {
      setSending(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const handleCopy = async (content: string) => {
    await Clipboard.setStringAsync(content);
    Alert.alert('EDUTRACK', language === 'vi' ? 'Đã sao chép' : 'Copied');
  };

  const handleClear = () => {
    Alert.alert(language === 'vi' ? 'Xóa lịch sử trò chuyện?' : 'Clear chat history?', '', [
      { text:t.common.cancel, style:'cancel' },
      { text:language === 'vi' ? 'Xóa' : 'Clear', style:'destructive', onPress:() => persistMessages([]) },
    ]);
  };

  return (
    <ScreenContainer scroll={false} contentStyle={{ paddingBottom: 8 }}>
      <AppHeader
        title={t.student.aiChat}
        portalLabel="EDUTRACK AI"
        rightSlot={
          messages.length > 0 ? (
            <Pressable
              disabled={sending} accessibilityLabel={language === 'vi' ? 'Xóa trò chuyện' : 'Clear chat'} onPress={handleClear}
              style={[styles.clearBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
            >
              <Trash2 size={16} color={colors.textMuted} />
            </Pressable>
          ) : undefined
        }
      />

      <View>
        <Text style={{ fontSize: 12, color: colors.textMuted }}>{t.student.aiChatLocalNotice}</Text>
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        style={{ flex: 1, marginVertical: SPACING.sm }}
        contentContainerStyle={{ gap: SPACING.sm, paddingBottom: 12 }}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <Card>
            <View style={{ alignItems: 'center', gap: 8, paddingVertical: SPACING.lg }}>
              <Bot size={32} color={colors.accentAi} />
              <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                {t.student.aiChat}
              </Text>
              <Text style={{ fontSize: 13, color: colors.textMuted, textAlign: 'center' }}>
                {t.student.aiChatWelcome}
              </Text>
            </View>
            {(language === 'vi'
              ? ['Tôi nên ôn tập môn nào hôm nay?', 'Giúp tôi lập kế hoạch cho tuần này']
              : ['What should I review today?', 'Help me plan this week']).map(prompt =>
              <Pressable key={prompt} accessibilityRole="button" onPress={() => setInput(prompt)}
                style={{backgroundColor:colors.accentAiSoft, padding:14, borderRadius:14}}>
                <Text style={{color:colors.accentAi, fontWeight:'600'}}>{prompt}</Text>
              </Pressable>)}
          </Card>
        }
        renderItem={({ item }) => {
          const isUser = item.role === 'user';
          const isErr = item.role === 'error';
          return (
            <View
              style={[
                styles.bubble,
                {
                  alignSelf: isUser ? 'flex-end' : 'flex-start',
                  backgroundColor: isUser
                    ? colors.primary
                    : isErr
                      ? colors.errorSoft
                      : colors.card,
                  borderColor: isUser ? colors.primary : isErr ? colors.error : colors.border,
                  borderWidth: 1,
                },
              ]}
            >
              {!isUser ? (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Badge label={isErr ? 'Error' : 'EDUTRACK AI'} tone={isErr ? 'error' : 'ai'} />
                  {!isErr ? (
                    <Pressable onPress={() => handleCopy(item.content)} hitSlop={8}>
                      <Copy size={14} color={colors.textMuted} />
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
              <Text
                selectable
                style={{
                  color: isUser ? '#FFFFFF' : isErr ? colors.error : colors.text,
                  fontSize: 14,
                  lineHeight: 20,
                }}
              >
                {item.content}
              </Text>
              {isErr && item.retryPrompt ? (
                <Pressable
                  onPress={() => sendPrompt(item.retryPrompt!)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}
                >
                  <RotateCcw size={14} color={colors.error} />
                  <Text style={{ color: colors.error, fontSize: 12, fontWeight: '700' }}>
                    {t.common.retry}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          );
        }}
      />

      {sending ? (
        <View style={styles.typingRow}>
          <ActivityIndicator size="small" color={colors.accentAi} />
          <Text style={{ fontSize: 12, color: colors.textMuted }}>EDUTRACK AI...</Text>
        </View>
      ) : null}

      <View
        style={[
          styles.composer,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <TextInput
          style={[styles.textInput, { color: colors.text }]}
          placeholder={t.student.aiChatPlaceholder}
          placeholderTextColor={colors.textMuted}
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={2000}
        />
        <Pressable
          onPress={() => sendPrompt(input)}
          disabled={sending || !input.trim()}
          style={[
            styles.sendBtn,
            { backgroundColor: input.trim() && !sending ? colors.primary : colors.surfaceMuted },
          ]}
        >
          <Send size={18} color="#FFFFFF" />
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  clearBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    maxWidth: '88%',
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 6,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    marginBottom: 4,
  },
  textInput: {
    flex: 1,
    maxHeight: 110,
    fontSize: 14,
    paddingVertical: 4,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
