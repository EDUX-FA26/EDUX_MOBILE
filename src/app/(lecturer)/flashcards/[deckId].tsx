import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Badge, Button, ChipBar, InputField } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { ApiErrorView, ItemCard, MutationError, PageNavigator, WorkspaceScreen, listRows, useCopy } from '../../../components/ui/WorkspaceScreen';
import { TopicApi } from '../../../services/api/admin.service';
import { FlashcardApi } from '../../../services/api/learning.service';
import { ClassApi } from '../../../services/api/studentAcademic.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { pickDocumentAsset, shareExcelReport } from '../../../utils/fileHelper';

type Option = string | { key?: string; text: string };
type Difficulty = 'easy' | 'medium' | 'hard';
type Flashcard = {
  id: string; type: string; question: string; answer: string; options?: Option[];
  explanation?: string; difficulty?: Difficulty; topic_id?: string; topic_name?: string; review_count?: number;
};
type Deck = {
  id: string; title: string; description?: string; subject_id: string; subject_name?: string;
  created_by: string; is_public: boolean; cards: Flashcard[];
};
type Topic = { id: string; name: string; code?: string };
type Preview = {
  previewId: string; validRowsCount: number; invalidRowsCount: number; catalogTopics: Topic[];
  rows: { rowNumber: number; question: string; rawTopic?: string; validationErrors: string[]; suggestedTopicId?: string }[];
};
const excelType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const group = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const;

export default function LecturerFlashcardDeckScreen() {
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const tenant = useSchoolStore((s) => s.currentTenant);
  return <DeckDetail key={`${tenant?.userId}:${tenant?.schoolId}:${deckId}`} deckId={deckId} />;
}

function DeckDetail({ deckId }: { deckId: string }) {
  const copy = useCopy();
  const router = useRouter();
  const cache = useQueryClient();
  const tenant = useSchoolStore((s) => s.currentTenant);
  const [tab, setTab] = useState('cards');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<Flashcard | 'new' | null>(null);
  const [page, setPage] = useState(1);
  const key = ['lecturer', 'flashcard-deck', tenant?.schoolId, tenant?.userId, deckId];
  const detail = useQuery({ queryKey: key, queryFn: async () => (await FlashcardApi.getDeckById(deckId)).data as Deck });
  const deck = detail.data;
  const owner = Boolean(deck && tenant?.userId === deck.created_by);
  const refresh = () => {
    setPage(1);
    void cache.invalidateQueries({ queryKey: key });
    void cache.invalidateQueries({ queryKey: ['lecturer', 'flashcard-decks'] });
  };
  const remove = useMutation({
    mutationFn: (id: string) => FlashcardApi.deleteCard(deckId, id),
    onSuccess: () => { setNotice(copy('Đã xóa thẻ.', 'Card deleted.')); refresh(); },
  });
  const confirmDelete = (card: Flashcard) => Alert.alert(
    copy('Xóa thẻ này?', 'Delete this card?'), card.question, [
      { text: copy('Hủy', 'Cancel'), style: 'cancel' },
      { text: copy('Xóa', 'Delete'), style: 'destructive', onPress: () => { setNotice(''); remove.mutate(card.id); } },
    ],
  );
  const tabs = [{ key: 'cards', label: copy('Thẻ học', 'Cards') }];
  if (owner) tabs.push(
    { key: 'import', label: copy('Nhập Excel', 'Excel import') },
    { key: 'access', label: copy('Chia sẻ với lớp', 'Class access') },
    { key: 'details', label: copy('Thông tin bộ thẻ', 'Deck details') },
  );
  const cards = deck?.cards ?? [];
  const pages = Math.max(1, Math.ceil(cards.length / 12));
  const current = Math.min(page, pages);
  return <WorkspaceScreen title={deck?.title || copy('Bộ thẻ học', 'Flashcard deck')} subtitle={deck?.subject_name} query={detail}>
    {deck ? <>
      <ItemCard title={copy('Tổng quan bộ thẻ', 'Deck overview')} detail={deck.description}>
        <View style={group}>
          <Badge label={copy(`${cards.length} thẻ`, `${cards.length} cards`)} />
          <Badge label={deck.is_public ? copy('Đã công bố', 'Published') : copy('Bản nháp', 'Draft')} tone={deck.is_public ? 'success' : 'warning'} />
        </View>
      </ItemCard>
      <ChipBar items={tabs} selectedKey={tab} onSelect={(value) => { setTab(value); setEditing(null); setNotice(''); remove.reset(); }} />
      {notice ? <SuccessNotice message={notice} /> : null}
      {tab === 'cards' ? <>
        <MutationError error={remove.error} />
        {owner && !editing ? <Button label={copy('Thêm thẻ', 'Add card')} onPress={() => { setNotice(''); setEditing('new'); }} /> : null}
        {editing && owner ? <CardEditor key={editing === 'new' ? 'new' : editing.id} deck={deck} card={editing === 'new' ? undefined : editing}
          onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); setNotice(copy('Đã lưu thẻ.', 'Card saved.')); refresh(); }} /> : null}
        {!cards.length ? <EmptyView title={copy('Bộ thẻ chưa có câu hỏi', 'This deck has no cards')} /> : null}
        {cards.slice((current - 1) * 12, current * 12).map((card) => <ItemCard key={card.id} title={card.question} detail={card.topic_name}>
          <Label>{copy(`Đáp án: ${card.answer}`, `Answer: ${card.answer}`)}</Label>
          {owner ? <View style={group}>
            <Button label={copy('Sửa', 'Edit')} variant="outline" onPress={() => { setNotice(''); setEditing(card); }} />
            <Button label={copy('Xóa', 'Delete')} variant="danger" disabled={remove.isPending} onPress={() => confirmDelete(card)} />
          </View> : null}
        </ItemCard>)}
        <PageNavigator page={current} count={pages} onChange={setPage} />
      </> : null}
      {owner && tab === 'import' ? <ExcelImport deckId={deck.id} onApplied={(count) => {
        setTab('cards'); setNotice(copy(`Đã nhập ${count} thẻ từ Excel.`, `Imported ${count} cards from Excel.`)); refresh();
      }} /> : null}
      {owner && tab === 'access' ? <ClassAccess deck={deck} onSaved={() => {
        setNotice(copy('Đã lưu quyền truy cập bộ thẻ.', 'Class access saved.')); refresh();
      }} /> : null}
      {owner && tab === 'details' ? <DeckSettings deck={deck} onSaved={(message) => { setNotice(message); refresh(); }}
        onDeleted={() => { refresh(); router.back(); }} /> : null}
    </> : null}
  </WorkspaceScreen>;
}

function Label({ children }: { children: React.ReactNode }) {
  const { colors } = useAppTheme();
  return <Text style={{ color: colors.textSecondary, fontSize: 14, lineHeight: 21 }}>{children}</Text>;
}

function SuccessNotice({ message }: { message: string }) {
  const { colors } = useAppTheme();
  return <Text accessibilityRole="alert" accessibilityLiveRegion="polite"
    style={{ color: colors.text, backgroundColor: colors.card, padding: 12, borderRadius: 12 }}>{message}</Text>;
}

function optionText(option: Option) {
  return typeof option === 'string' ? option : option.text;
}

function CardEditor({ deck, card, onCancel, onSaved }: { deck: Deck; card?: Flashcard; onCancel: () => void; onSaved: () => void }) {
  const copy = useCopy();
  const tenant = useSchoolStore((s) => s.currentTenant);
  const locked = Boolean(card && (card.type !== 'multiple_choice' || (card.review_count ?? 0) > 0));
  const original = card?.options ?? [];
  const labels = Array.from({ length: Math.max(4, original.length) }, (_, index) => original[index] ? optionText(original[index]) : '');
  const [question, setQuestion] = useState(card?.question ?? '');
  const [options, setOptions] = useState(labels);
  const [answerIndex, setAnswerIndex] = useState(() => {
    const index = labels.findIndex((label) => label && label === card?.answer);
    return index >= 0 ? index : original.findIndex((option) => typeof option !== 'string' && option.key === card?.answer);
  });
  const [explanation, setExplanation] = useState(card?.explanation ?? '');
  const [difficulty, setDifficulty] = useState<Difficulty>(card?.difficulty ?? 'medium');
  const [topicId, setTopicId] = useState(card?.topic_id || '');
  const topics = useQuery({
    queryKey: ['lecturer', 'flashcard-topics', tenant?.schoolId, tenant?.userId, deck.subject_id],
    enabled: !locked,
    queryFn: async () => {
      const response = await TopicApi.list(deck.subject_id);
      return listRows(response).filter((topic) => topic.status === 'approved' && !topic.review_required && topic.is_active !== false && topic.parent_id == null)
        .map((topic) => ({ id: String(topic.id), name: String(topic.name), code: String(topic.code ?? '') }));
    },
  });
  const choices = options.map((text, index) => ({
    key: typeof original[index] === 'object' && original[index].key ? original[index].key : String.fromCharCode(65 + index),
    text: text.trim(),
  })).filter((choice) => choice.text);
  const answer = options[answerIndex]?.trim() ?? '';
  const uniqueChoices = new Set(choices.map((choice) => choice.text.toLowerCase())).size === choices.length;
  const canSave = locked || (Boolean(question.trim() && answer && (card || topicId)) && choices.length >= 2 && uniqueChoices);
  const save = useMutation({
    mutationFn: () => {
      const extras = { explanation: explanation.trim(), difficulty };
      const payload = locked ? extras : {
        ...extras, question: question.trim(), options: choices, answer,
        ...(topicId && topicId !== card?.topic_id ? { topicId } : {}),
      };
      return card ? FlashcardApi.updateCard(deck.id, card.id, payload) : FlashcardApi.createCard(deck.id, { ...payload, type: 'multiple_choice' });
    },
    onSuccess: onSaved,
  });
  return <ItemCard title={card ? copy('Sửa thẻ', 'Edit card') : copy('Thêm thẻ trắc nghiệm', 'Add multiple-choice card')}
    detail={locked ? copy('Với thẻ đã có lượt ôn tập hoặc thẻ định dạng cũ, bạn có thể chỉnh giải thích và độ khó.', 'For reviewed or legacy cards, you can edit the explanation and difficulty.') : undefined}>
    {locked ? <Label>{card?.question}</Label> : <>
      <InputField label={copy('Câu hỏi', 'Question')} value={question} onChangeText={setQuestion} multiline />
      {options.map((option, index) => <InputField key={index} label={copy(`Lựa chọn ${String.fromCharCode(65 + index)}`, `Option ${String.fromCharCode(65 + index)}`)}
        value={option} onChangeText={(value) => setOptions((previous) => previous.map((part, item) => item === index ? value : part))} />)}
      <Label>{copy('Chọn đáp án đúng. Cần ít nhất hai lựa chọn khác nhau.', 'Select the correct answer. Enter at least two distinct options.')}</Label>
      <ChipBar items={options.flatMap((option, index) => option.trim() ? [{ key: String(index), label: String.fromCharCode(65 + index) }] : [])}
        selectedKey={String(answerIndex)} onSelect={(key) => setAnswerIndex(Number(key))} />
      {topics.isPending ? <LoadingView /> : null}
      {topics.isError ? <ApiErrorView error={topics.error} onRetry={() => void topics.refetch()} /> : null}
      {topics.data?.length ? <TopicPicker topics={topics.data} selected={topicId} onSelect={setTopicId} /> : null}
      {topics.data?.length === 0 ? <Label>{copy('Môn học chưa có chủ đề chuẩn đã duyệt.', 'This subject has no approved canonical topics.')}</Label> : null}
      {card?.topic_name && !topics.data?.some((topic) => topic.id === topicId) ? <Label>{copy(`Chủ đề hiện tại: ${card.topic_name}`, `Current topic: ${card.topic_name}`)}</Label> : null}
    </>}
    <InputField label={copy('Giải thích', 'Explanation')} value={explanation} onChangeText={setExplanation} multiline />
    <ChipBar selectedKey={difficulty} onSelect={(value) => setDifficulty(value as Difficulty)}
      items={[{ key: 'easy', label: copy('Dễ', 'Easy') }, { key: 'medium', label: copy('Vừa', 'Medium') }, { key: 'hard', label: copy('Khó', 'Hard') }]} />
    <MutationError error={save.error} />
    <View style={group}>
      <Button label={copy('Lưu thẻ', 'Save card')} disabled={!canSave} loading={save.isPending} onPress={() => save.mutate()} />
      <Button label={copy('Hủy', 'Cancel')} variant="outline" disabled={save.isPending} onPress={onCancel} />
    </View>
  </ItemCard>;
}

function TopicPicker({ topics, selected, onSelect }: { topics: Topic[]; selected: string; onSelect: (id: string) => void }) {
  const copy = useCopy();
  const [search, setSearch] = useState('');
  const searchText = search.trim().toLowerCase();
  const ordered = topics.filter((topic) => `${topic.code ?? ''} ${topic.name}`.toLowerCase().includes(searchText));
  const selection = topics.find((topic) => topic.id === selected);
  return <View style={{ gap: 8 }}>
    <Label>{selection ? copy(`Đã chọn: ${selection.name}`, `Selected: ${selection.name}`) : copy('Chọn chủ đề chuẩn đã duyệt', 'Select an approved canonical topic')}</Label>
    {topics.length > 8 ? <InputField label={copy('Tìm tên hoặc mã chủ đề', 'Find a topic by name or code')} value={search} onChangeText={setSearch} /> : null}
    {ordered.length ? <ChipBar items={ordered.map((topic) => ({ key: topic.id, label: topic.code ? `${topic.code} · ${topic.name}` : topic.name }))}
      selectedKey={selected} onSelect={onSelect} /> : <Label>{copy('Không tìm thấy chủ đề phù hợp.', 'No matching topics.')}</Label>}
  </View>;
}

function ExcelImport({ deckId, onApplied }: { deckId: string; onApplied: (count: number) => void }) {
  const copy = useCopy();
  const [preview, setPreview] = useState<Preview>();
  const [assigned, setAssigned] = useState<Record<number, string>>({});
  const [page, setPage] = useState(1);
  const template = useMutation({
    mutationFn: () => shareExcelReport('EDUX_Flashcard_Template.xlsx', () => FlashcardApi.downloadImportTemplate(deckId)),
  });
  const upload = useMutation({
    mutationFn: async () => {
      const file = await pickDocumentAsset({ type: [excelType, 'application/octet-stream'] });
      if (!file) return undefined;
      if (!file.name.toLowerCase().endsWith('.xlsx')) throw new Error(copy('Chọn tệp Excel định dạng .xlsx.', 'Choose an .xlsx workbook.'));
      return (await FlashcardApi.previewImportCards(deckId, file)).data as Preview;
    },
    onSuccess: (result) => {
      if (!result) return;
      setPreview(result); setAssigned({}); setPage(1); commit.reset();
    },
  });
  const valid = preview?.rows.filter((row) => row.validationErrors.length === 0) ?? [];
  const completed = valid.filter((row) => Boolean(assigned[row.rowNumber])).length;
  const commit = useMutation({
    mutationFn: async () => {
      if (!preview) throw new Error(copy('Chọn tệp Excel trước.', 'Select an Excel workbook first.'));
      return FlashcardApi.confirmImportCards(deckId, {
        previewId: preview.previewId,
        idempotencyKey: preview.previewId,
        rows: valid.map(({ rowNumber }) => ({ rowNumber, topicId: assigned[rowNumber] })),
      });
    },
    onSuccess: (result) => onApplied(result.data.importedCount),
  });
  const expired = isAxiosError(commit.error) && commit.error.response?.status === 410;
  const busy = upload.isPending || commit.isPending;
  return <>
    <ItemCard title={copy('Nhập câu hỏi từ Excel', 'Import questions from Excel')}
      detail={copy('Tải mẫu .xlsx, chọn tệp và xác nhận chủ đề cho từng dòng hợp lệ trước khi lưu.', 'Download the .xlsx template, choose a file and confirm the topic for each valid row before saving.')}>
      <View style={group}>
        <Button label={copy('Tải tệp mẫu', 'Get template')} variant="outline" loading={template.isPending} onPress={() => template.mutate()} />
        <Button label={copy('Chọn tệp Excel', 'Choose Excel file')} loading={upload.isPending} disabled={commit.isPending} onPress={() => upload.mutate()} />
      </View>
      <MutationError error={upload.error ?? template.error} />
    </ItemCard>
    {preview ? <>
      <ItemCard title={copy('Kết quả kiểm tra tệp', 'Workbook check')}
        detail={copy(
          `${preview.validRowsCount} dòng hợp lệ · ${preview.invalidRowsCount} dòng lỗi · Đã chọn chủ đề ${completed}/${valid.length}`,
          `${preview.validRowsCount} valid · ${preview.invalidRowsCount} invalid · ${completed}/${valid.length} topics selected`,
        )}>
        {preview.invalidRowsCount ? <Label>{copy('EDUX sẽ bỏ qua các dòng có lỗi. Bạn có thể sửa tệp và chọn lại để nhập các dòng đó.', 'EDUX skips invalid rows. Fix the workbook and select it again to include them.')}</Label> : null}
        {valid.length && !preview.catalogTopics.length ? <Label>{copy('Môn học chưa có chủ đề chuẩn đã duyệt.', 'This subject has no approved canonical topics.')}</Label> : null}
      </ItemCard>
      {preview.rows.slice((page - 1) * 5, page * 5).map((row) => {
        const hint = preview.catalogTopics.find((topic) => topic.id === row.suggestedTopicId);
        return <ItemCard key={row.rowNumber} title={copy(`Dòng ${row.rowNumber}`, `Row ${row.rowNumber}`)} detail={row.question}>
          {row.rawTopic ? <Label>{copy(`Chủ đề trong tệp: ${row.rawTopic}`, `Topic in workbook: ${row.rawTopic}`)}</Label> : null}
          {row.validationErrors.length ? row.validationErrors.map((error, index) => <Label key={index}>{error}</Label>) : <>
            {hint ? <Label>{copy(`Gợi ý: ${hint.name}`, `Suggestion: ${hint.name}`)}</Label> : null}
            <TopicPicker topics={preview.catalogTopics} selected={assigned[row.rowNumber] ?? ''}
              onSelect={(id) => { if (!busy) setAssigned((previous) => ({ ...previous, [row.rowNumber]: id })); }} />
          </>}
        </ItemCard>;
      })}
      <PageNavigator page={page} count={Math.ceil(preview.rows.length / 5)} onChange={setPage} />
      <MutationError error={commit.error} />
      <Button label={copy('Xác nhận nhập các dòng hợp lệ', 'Import valid rows')} loading={commit.isPending}
        disabled={busy || expired || valid.length === 0 || completed !== valid.length} onPress={() => commit.mutate()} />
    </> : null}
  </>;
}

function ClassAccess({ deck, onSaved }: { deck: Deck; onSaved: () => void }) {
  const copy = useCopy();
  const tenant = useSchoolStore((s) => s.currentTenant);
  const [changes, setChanges] = useState<Record<string, boolean>>({});
  const access = useQuery({ queryKey: ['lecturer', 'flashcard-class-access', tenant?.schoolId, tenant?.userId, deck.id],
    queryFn: () => FlashcardApi.getClassAccess(deck.id) });
  const classes = useQuery({
    queryKey: ['lecturer', 'flashcard-access-classes', tenant?.schoolId, tenant?.userId],
    queryFn: async () => {
      const items = [];
      for (let page = 1; ; page++) {
        const response = await ClassApi.list({ page, limit: 100 });
        items.push(...response.data);
        if (page >= (response.pagination.totalPages ?? 1) || response.data.length === 0) return items;
      }
    },
  });
  const current = listRows(access.data).map((row) => ({
    id: String(row.class_id), title: String(row.class_code ?? row.class_id), detail: String(row.semester_name ?? ''),
  }));
  const entries = new Map(current.map((item) => [item.id, item]));
  classes.data?.forEach((item) => entries.set(item.id, { id: item.id, title: item.class_code, detail: item.semester_name ?? '' }));
  const enabled = new Set(current.map((item) => item.id));
  Object.entries(changes).forEach(([id, checked]) => { if (checked) enabled.add(id); else enabled.delete(id); });
  const save = useMutation({
    mutationFn: () => FlashcardApi.setClassAccess(deck.id, [...enabled]),
    onSuccess: async () => { await access.refetch(); setChanges({}); onSaved(); },
  });
  return <ItemCard title={copy('Chia sẻ bộ thẻ với lớp', 'Share this deck with classes')}
    detail={copy('Khi lưu, bộ thẻ sẽ được công bố cho các lớp đã chọn. Bỏ chọn tất cả để đưa về bản nháp.', 'Saving publishes the deck for selected classes. Clear all selections to return it to draft.')}>
    {access.isPending || classes.isPending ? <LoadingView /> : null}
    {access.isError ? <ApiErrorView error={access.error} onRetry={() => void access.refetch()} /> : null}
    {classes.isError ? <ApiErrorView error={classes.error} onRetry={() => void classes.refetch()} /> : null}
    {entries.size === 0 && classes.isSuccess ? <EmptyView title={copy('Chưa có lớp để chia sẻ', 'No classes available')} /> : null}
    {[...entries.values()].map((item) => <View key={item.id} style={{ gap: 4 }}>
      <Label>{[item.title, item.detail].filter(Boolean).join(' · ')}</Label>
      <Button variant={enabled.has(item.id) ? 'secondary' : 'outline'} disabled={save.isPending || !access.isSuccess}
        label={enabled.has(item.id) ? copy('Đã chọn · Bỏ chọn', 'Selected · Remove') : copy('Chọn lớp', 'Select class')}
        onPress={() => setChanges((previous) => ({ ...previous, [item.id]: !enabled.has(item.id) }))} />
    </View>)}
    {!deck.cards.length ? <Label>{copy('Thêm câu hỏi trước khi chia sẻ bộ thẻ.', 'Add a card before sharing the deck.')}</Label> : null}
    <MutationError error={save.error} />
    <Button label={copy('Lưu các lớp đã chọn', 'Save selected classes')} loading={save.isPending}
      disabled={!access.isSuccess || !Object.keys(changes).length || (enabled.size > 0 && !deck.cards.length)} onPress={() => save.mutate()} />
  </ItemCard>;
}

function DeckSettings({ deck, onSaved, onDeleted }: { deck: Deck; onSaved: (message: string) => void; onDeleted: () => void }) {
  const copy = useCopy();
  const tenant = useSchoolStore((s) => s.currentTenant);
  const [title, setTitle] = useState(deck.title);
  const [description, setDescription] = useState(deck.description ?? '');
  const stats = useQuery({
    queryKey: ['lecturer', 'flashcard-review-stats', tenant?.schoolId, tenant?.userId, deck.id], queryFn: () => FlashcardApi.getReviewStats(deck.id),
  });
  const action = useMutation({
    mutationFn: (type: 'update' | 'publish' | 'delete') => {
      if (type === 'publish') return FlashcardApi.publishDeck(deck.id);
      if (type === 'delete') return FlashcardApi.deleteDeck(deck.id);
      return FlashcardApi.updateDeck(deck.id, { title: title.trim(), description: description.trim() });
    },
    onSuccess: (_, type) => {
      if (type === 'delete') onDeleted();
      else onSaved(type === 'publish' ? copy('Đã công bố bộ thẻ.', 'Deck published.') : copy('Đã lưu thông tin.', 'Deck details saved.'));
    },
  });
  return <>
    <ItemCard title={copy('Thông tin bộ thẻ', 'Deck details')}>
      <InputField label={copy('Tên bộ thẻ', 'Deck title')} value={title} onChangeText={setTitle} maxLength={255} />
      <InputField label={copy('Mô tả', 'Description')} value={description} onChangeText={setDescription} maxLength={2000} multiline />
      <MutationError error={action.error} />
      <View style={group}>
        <Button label={copy('Lưu thông tin', 'Save details')} loading={action.isPending && action.variables === 'update'}
          disabled={action.isPending || !title.trim()} onPress={() => action.mutate('update')} />
        {!deck.is_public ? <Button label={copy('Công bố', 'Publish')} variant="outline" loading={action.isPending && action.variables === 'publish'}
          disabled={action.isPending || !deck.cards.length} onPress={() => action.mutate('publish')} /> : null}
        <Button label={copy('Xóa bộ thẻ', 'Delete deck')} variant="danger" loading={action.isPending && action.variables === 'delete'}
          disabled={action.isPending} onPress={() => Alert.alert(copy('Xóa bộ thẻ này?', 'Delete this deck?'), deck.title, [
            { text: copy('Hủy', 'Cancel'), style: 'cancel' },
            { text: copy('Xóa', 'Delete'), style: 'destructive', onPress: () => action.mutate('delete') },
          ])} />
      </View>
    </ItemCard>
    <ItemCard title={copy('Lượt ôn tập của bạn', 'Your review activity')}>
      {stats.isPending ? <LoadingView /> : null}
      {stats.isError ? <ApiErrorView error={stats.error} onRetry={() => void stats.refetch()} /> : null}
      {stats.data?.data ? <View style={group}>
        <Badge label={copy(`${stats.data.data.total_reviews} lượt ôn`, `${stats.data.data.total_reviews} reviews`)} />
        <Badge label={copy(`${stats.data.data.reviewed_cards} thẻ đã ôn`, `${stats.data.data.reviewed_cards} cards reviewed`)} />
        {stats.data.data.total_reviews > 0 ? <Badge label={copy(`${stats.data.data.accuracy}% chính xác`, `${stats.data.data.accuracy}% accuracy`)} /> : null}
      </View> : null}
    </ItemCard>
  </>;
}

