import React, { useMemo, useState } from 'react';
import { createCompactStyles } from '@/constants/compact';
import { View, Text, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { brand, shadows } from '@/constants/brand';
import { useMarketContext } from '@/context/MarketContext';
import { OnboardingBackground } from '@/components/onboarding-background';

function buildAutoTitle(text: string) {
  const compact = text.replace(/\s+/g, ' ').trim();
  if (!compact) return 'Study capture';
  return compact.length > 42 ? `${compact.slice(0, 39).trim()}...` : compact;
}

function formatCaptureDate(timestamp: number) {
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export default function FlashcardsScreen() {
  const {
    studyNotes,
    flashcards,
    dueFlashcards,
    reviewFlashcard,
    addStudyNote,
    createFlashcardsFromText,
  } = useMarketContext();

  const [showAnswer, setShowAnswer] = useState(false);
  const [captureTitle, setCaptureTitle] = useState('');
  const [captureContent, setCaptureContent] = useState('');

  const currentCard = dueFlashcards[0] ?? null;
  const masteryRate = useMemo(() => {
    if (flashcards.length === 0) return 0;
    const total = flashcards.reduce((sum, card) => sum + card.correctReviews, 0);
    const reviews = flashcards.reduce((sum, card) => sum + Math.max(card.reviews, 1), 0);
    return Math.round((total / reviews) * 100);
  }, [flashcards]);

  const recentNotes = useMemo(
    () => [...studyNotes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4),
    [studyNotes]
  );
  const canSaveCapture = captureContent.trim().length > 0;

  const noteCardCounts = useMemo(() => {
    const counts = new Map<string, number>();
    flashcards.forEach((card) => {
      if (!card.sourceTitle) return;
      counts.set(card.sourceTitle, (counts.get(card.sourceTitle) ?? 0) + 1);
    });
    return counts;
  }, [flashcards]);

  const handleReview = (isCorrect: boolean) => {
    if (!currentCard) return;
    reviewFlashcard(currentCard.id, isCorrect);
    setShowAnswer(false);
  };

  const handleSaveCapture = (makeCards: boolean) => {
    const content = captureContent.trim();
    if (!content) return;

    const title = captureTitle.trim() || buildAutoTitle(content);
    const note = addStudyNote(title, content);
    if (!note) return;

    if (makeCards) {
      createFlashcardsFromText(content, undefined, note.id);
    }

    setCaptureTitle('');
    setCaptureContent('');
  };

  const handleGenerateFromNote = (noteId: string, content: string) => {
    if ((noteCardCounts.get(noteId) ?? 0) > 0) return;
    createFlashcardsFromText(content, undefined, noteId);
  };

  return (
    <SafeAreaView style={styles.container}>
      <OnboardingBackground />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.headerButton}>
            <Ionicons name="arrow-back" size={20} color={brand.colors.ink} />
          </Pressable>
          <View style={styles.topBarChip}>
            <Ionicons name="layers-outline" size={14} color={brand.colors.primary} />
            <Text style={styles.topBarChipText}>Revision deck</Text>
          </View>
        </View>

        <View style={styles.heroCard}>
          <LinearGradient colors={['rgba(255,255,255,0.84)', 'rgba(255,255,255,0.3)']} style={[StyleSheet.absoluteFillObject, { borderRadius: 24 }]} />
          <Text style={styles.heroEyebrow}>REVISION FLOW</Text>
          <Text style={styles.heroTitle}>Save what you studied. Revise it when you need it.</Text>
          <Text style={styles.heroBody}>
            Finish a session, drop your notes here, and the app keeps them ready for quick revision cards later.
          </Text>
          <View style={styles.heroStatsRow}>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatLabel}>Due now</Text>
              <Text style={styles.heroStatValue}>{dueFlashcards.length}</Text>
            </View>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatLabel}>Saved notes</Text>
              <Text style={styles.heroStatValue}>{studyNotes.length}</Text>
            </View>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatLabel}>Deck size</Text>
              <Text style={styles.heroStatValue}>{flashcards.length}</Text>
            </View>
          </View>
        </View>

        <View style={styles.captureCard}>
          <Text style={styles.captureEyebrow}>STUDY CAPTURE</Text>
          <Text style={styles.captureTitle}>Turn finished study into easy revision.</Text>
          <Text style={styles.captureBody}>
            Add the topic and a few quick notes. You can save the note alone or instantly create cards from it.
          </Text>
          <TextInput
            style={styles.titleInput}
            placeholder="Topic or chapter"
            placeholderTextColor={brand.colors.inkSoft}
            value={captureTitle}
            onChangeText={setCaptureTitle}
          />
          <TextInput
            style={styles.contentInput}
            placeholder="What did you study? Write the key ideas, formulas, mistakes, or facts you want to remember."
            placeholderTextColor={brand.colors.inkSoft}
            value={captureContent}
            onChangeText={setCaptureContent}
            multiline
            textAlignVertical="top"
          />
          <View style={styles.captureActions}>
            <Pressable
              style={[styles.captureSecondaryButton, !canSaveCapture && styles.captureButtonDisabled]}
              onPress={() => handleSaveCapture(false)}
              disabled={!canSaveCapture}>
              <Ionicons name="document-text-outline" size={16} color={brand.colors.ink} />
              <Text style={styles.captureSecondaryButtonText}>Save note</Text>
            </Pressable>
            <Pressable
              style={[styles.capturePrimaryButton, !canSaveCapture && styles.captureButtonDisabled]}
              onPress={() => handleSaveCapture(true)}
              disabled={!canSaveCapture}>
              <Ionicons name="sparkles-outline" size={16} color={brand.colors.ink} />
              <Text style={styles.capturePrimaryButtonText}>Save + make cards</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.notesCard}>
          <Text style={styles.notesTitle}>Recent study captures</Text>
          <Text style={styles.notesBody}>Everything you finish studying can stay here, then become revision cards whenever you want.</Text>
          {recentNotes.length > 0 ? (
            <View style={styles.noteList}>
              {recentNotes.map((note) => {
                const cardCount = noteCardCounts.get(note.id) ?? 0;
                return (
                  <View key={note.id} style={styles.noteRow}>
                    <View style={styles.noteCopy}>
                      <Text style={styles.noteTitle} numberOfLines={1}>{note.title}</Text>
                      <Text style={styles.noteMeta}>{formatCaptureDate(note.updatedAt)} • {cardCount > 0 ? `${cardCount} cards ready` : 'No cards yet'}</Text>
                      <Text style={styles.noteExcerpt} numberOfLines={2}>{note.content}</Text>
                    </View>
                    <Pressable
                      style={[styles.noteActionButton, cardCount > 0 && styles.noteActionButtonDone]}
                      onPress={() => handleGenerateFromNote(note.id, note.content)}
                      disabled={cardCount > 0}>
                      <Text style={styles.noteActionButtonText}>{cardCount > 0 ? 'Ready' : 'Make cards'}</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.notesEmptyState}>
              <Ionicons name="book-outline" size={20} color={brand.colors.inkSoft} />
              <Text style={styles.notesEmptyStateText}>Your study captures will appear here after you save them.</Text>
            </View>
          )}
        </View>

        {currentCard ? (
          <View style={styles.card}>
            <Text style={styles.cardEyebrow}>REVISION NOW</Text>
            <Text style={styles.cardFront}>{currentCard.front}</Text>
            {showAnswer ? (
              <View style={styles.answerWrap}>
                <Text style={styles.answerLabel}>Answer</Text>
                <Text style={styles.cardBack}>{currentCard.back}</Text>
              </View>
            ) : (
              <Text style={styles.cardHint}>Think first, then reveal the answer when you are ready.</Text>
            )}
            <View style={styles.actionRow}>
              <Pressable style={styles.secondaryButton} onPress={() => setShowAnswer((value) => !value)}>
                <Ionicons name="eye-outline" size={16} color={brand.colors.ink} />
                <Text style={styles.secondaryButtonText}>{showAnswer ? 'Hide answer' : 'Show answer'}</Text>
              </Pressable>
            </View>
            <View style={styles.reviewRow}>
              <Pressable style={styles.reviewButtonSoft} onPress={() => handleReview(false)}>
                <Ionicons name="refresh-outline" size={18} color={brand.colors.ink} />
                <Text style={styles.reviewButtonText}>Again</Text>
              </Pressable>
              <Pressable style={styles.reviewButtonStrong} onPress={() => handleReview(true)}>
                <Ionicons name="checkmark-circle-outline" size={18} color={brand.colors.ink} />
                <Text style={styles.reviewButtonText}>Good</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons name="school-outline" size={24} color={brand.colors.inkSoft} style={{ marginBottom: 8 }} />
            <Text style={styles.emptyTitle}>No cards due right now</Text>
            <Text style={styles.emptyBody}>
              Save what you studied above and create cards whenever you want a revision deck ready.
            </Text>
          </View>
        )}

        <View style={styles.masteryCard}>
          <Text style={styles.masteryLabel}>Mastery rate</Text>
          <Text style={styles.masteryValue}>{masteryRate}%</Text>
          <Text style={styles.masteryBody}>Correct-review rate across your current deck.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = createCompactStyles({
  container: { flex: 1, backgroundColor: brand.colors.canvas },
  scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 112, gap: 14 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.soft,
  },
  topBarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderWidth: 1,
    borderColor: brand.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  topBarChipText: { color: brand.colors.ink, fontSize: 12, fontWeight: '800' },
  heroCard: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'white',
    padding: 20,
    ...shadows.soft,
  },
  heroEyebrow: {
    color: brand.colors.inkSoft,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  heroTitle: { color: brand.colors.ink, fontSize: 22, fontWeight: '900', lineHeight: 28, marginBottom: 8 },
  heroBody: { color: brand.colors.inkSoft, fontSize: 14, lineHeight: 21, marginBottom: 14 },
  heroStatsRow: { flexDirection: 'row', gap: 10 },
  heroStat: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: brand.colors.border,
    padding: 12,
  },
  heroStatLabel: { color: brand.colors.inkSoft, fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  heroStatValue: { color: brand.colors.ink, fontSize: 22, fontWeight: '900', marginTop: 4 },
  captureCard: {
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderWidth: 1,
    borderColor: 'white',
    padding: 18,
    ...shadows.soft,
  },
  captureEyebrow: {
    color: brand.colors.primary,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
    marginBottom: 8,
  },
  captureTitle: { color: brand.colors.ink, fontSize: 20, fontWeight: '900', lineHeight: 26, marginBottom: 6 },
  captureBody: { color: brand.colors.inkSoft, fontSize: 14, lineHeight: 21, marginBottom: 14 },
  titleInput: {
    borderRadius: 14,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: brand.colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: brand.colors.ink,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
  },
  contentInput: {
    minHeight: 132,
    borderRadius: 16,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: brand.colors.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: brand.colors.ink,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 12,
  },
  captureActions: { flexDirection: 'row', gap: 10 },
  captureSecondaryButton: {
    flex: 0.42,
    borderRadius: 14,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: brand.colors.border,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  capturePrimaryButton: {
    flex: 0.58,
    borderRadius: 14,
    backgroundColor: brand.colors.primarySoft,
    borderWidth: 1,
    borderColor: brand.colors.border,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  captureButtonDisabled: {
    opacity: 0.55,
  },
  captureSecondaryButtonText: { color: brand.colors.ink, fontSize: 13, fontWeight: '800' },
  capturePrimaryButtonText: { color: brand.colors.ink, fontSize: 13, fontWeight: '800' },
  notesCard: {
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderWidth: 1,
    borderColor: 'white',
    padding: 18,
    ...shadows.soft,
  },
  notesTitle: { color: brand.colors.ink, fontSize: 19, fontWeight: '900', marginBottom: 6 },
  notesBody: { color: brand.colors.inkSoft, fontSize: 14, lineHeight: 21, marginBottom: 14 },
  noteList: { gap: 12 },
  noteRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderWidth: 1,
    borderColor: brand.colors.border,
    padding: 12,
  },
  noteCopy: { flex: 1 },
  noteTitle: { color: brand.colors.ink, fontSize: 14, fontWeight: '800', marginBottom: 3 },
  noteMeta: { color: brand.colors.primary, fontSize: 12, fontWeight: '700', marginBottom: 4 },
  noteExcerpt: { color: brand.colors.inkSoft, fontSize: 13, lineHeight: 19 },
  noteActionButton: {
    borderRadius: 999,
    backgroundColor: brand.colors.primarySoft,
    borderWidth: 1,
    borderColor: brand.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  noteActionButtonDone: {
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  noteActionButtonText: { color: brand.colors.ink, fontSize: 12, fontWeight: '800' },
  notesEmptyState: {
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderWidth: 1,
    borderColor: brand.colors.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  notesEmptyStateText: { flex: 1, color: brand.colors.inkSoft, fontSize: 13, lineHeight: 19 },
  card: {
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.84)',
    borderWidth: 1,
    borderColor: 'white',
    padding: 20,
    ...shadows.soft,
  },
  cardEyebrow: { color: brand.colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: 10 },
  cardFront: { color: brand.colors.ink, fontSize: 24, fontWeight: '900', lineHeight: 32, marginBottom: 14 },
  cardHint: { color: brand.colors.inkSoft, fontSize: 14, lineHeight: 21, marginBottom: 14 },
  answerWrap: {
    borderRadius: 18,
    backgroundColor: brand.colors.surfaceSoft,
    borderWidth: 1,
    borderColor: brand.colors.border,
    padding: 14,
    marginBottom: 14,
  },
  answerLabel: { color: brand.colors.primary, fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
  cardBack: { color: brand.colors.ink, fontSize: 15, lineHeight: 22 },
  actionRow: { marginBottom: 12 },
  secondaryButton: {
    borderRadius: 14,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: brand.colors.border,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryButtonText: { color: brand.colors.ink, fontSize: 13, fontWeight: '800' },
  reviewRow: { flexDirection: 'row', gap: 10 },
  reviewButtonSoft: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1,
    borderColor: brand.colors.border,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  reviewButtonStrong: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: brand.colors.primarySoft,
    borderWidth: 1,
    borderColor: brand.colors.border,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  reviewButtonText: { color: brand.colors.ink, fontSize: 14, fontWeight: '900' },
  emptyCard: {
    alignItems: 'center',
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: 'white',
    padding: 24,
    ...shadows.soft,
  },
  emptyTitle: { color: brand.colors.ink, fontSize: 20, fontWeight: '900', marginBottom: 6 },
  emptyBody: { color: brand.colors.inkSoft, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  masteryCard: {
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderWidth: 1,
    borderColor: 'white',
    padding: 16,
    ...shadows.soft,
  },
  masteryLabel: {
    color: brand.colors.inkSoft,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  masteryValue: { color: brand.colors.ink, fontSize: 28, fontWeight: '900', marginBottom: 4 },
  masteryBody: { color: brand.colors.inkSoft, fontSize: 13, lineHeight: 19 },
});
