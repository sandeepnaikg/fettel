import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, Image, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { useAppContext } from '@/context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

interface Room {
	id: string
	name: string
	tag: string
	onlineCount: number
	icon: React.ComponentProps<typeof Ionicons>['name']
	description: string
}

const STUDY_ROOMS: Room[] = [
	{
		id: 'r1',
		name: 'Silent Library 24/7',
		tag: 'Absolute Silence',
		onlineCount: 48,
		icon: 'business-outline',
		description: 'Cameras / avatars active, strict zero microphone policy. Pure presence.'
	},
	{
		id: 'r2',
		name: 'Deep Sprint 50/10',
		tag: 'Intervals',
		onlineCount: 29,
		icon: 'timer-outline',
		description: 'Synchronized 50-minute Pomodoro bursts with 10-minute stretch windows.'
	},
	{
		id: 'r3',
		name: 'UPSC & Civil Services Hall',
		tag: 'Exam Focused',
		onlineCount: 65,
		icon: 'school-outline',
		description: 'General studies revision, daily answer writing, and syllabus check-ins.'
	},
	{
		id: 'r4',
		name: 'STEM & Code Laboratory',
		tag: 'Problem Solving',
		onlineCount: 34,
		icon: 'code-slash-outline',
		description: 'Algorithms, physics problem sets, and organic chemistry breakdowns.'
	}
]

const LEADERBOARD_USERS = [
	{ rank: 1, name: 'Ananya S.', hours: '7.8h', streak: 21, xp: 2840, avatar: 'AS' },
	{ rank: 2, name: 'Marcus V.', hours: '6.5h', streak: 14, xp: 2420, avatar: 'MV' },
	{ rank: 3, name: 'Priya Patel', hours: '5.9h', streak: 18, xp: 2150, avatar: 'PP' },
	{ rank: 4, name: 'Alex Chen (You)', hours: '4.5h', streak: 3, xp: 1450, avatar: 'AC' },
	{ rank: 5, name: 'Devon K.', hours: '4.2h', streak: 9, xp: 1380, avatar: 'DK' }
]

const MENTOR_POSTS = [
	{
		id: 'm1',
		author: 'Prof. David Thorne',
		badge: 'Cognitive Science Mentor',
		time: '2h ago',
		content:
			'Reminder: When reviewing flashcards, do NOT reveal the answer early. Active recall requires cognitive strain; that friction is literally synaptic rewiring in progress.',
		likes: 142
	},
	{
		id: 'm2',
		author: 'Sarah Lin, AIR 4',
		badge: 'UPSC Topper & Coach',
		time: '5h ago',
		content:
			'The syllabus is finite, but panic is infinite. Break your remaining chapters into 25-minute bites and let Nuclear Mode guard your gate.',
		likes: 215
	}
]

export default function CommunityScreen() {
	const [activeSection, setActiveSection] = useState<'rooms' | 'live' | 'leaderboard' | 'feed'>('rooms')
	const [activeRoom, setActiveRoom] = useState<Room | null>(STUDY_ROOMS[0])
	const [liveRoomMuted, setLiveRoomMuted] = useState(true)

	const handleEnterRoom = (room: Room) => {
		setActiveRoom(room)
		setActiveSection('live')
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Study Rooms & Community</Text>
				<View style={styles.liveIndicatorPill}>
					<View style={styles.liveGreenPulse} />
					<Text style={styles.liveIndicatorText}>176 Online</Text>
				</View>
			</View>

			{/* Navigation Tabs */}
			<View style={styles.segmentedRow}>
				<Pressable
					style={[styles.segmentBtn, activeSection === 'rooms' && styles.segmentBtnActive]}
					onPress={() => setActiveSection('rooms')}
				>
					<Text style={[styles.segmentText, activeSection === 'rooms' && styles.segmentTextActive]}>Rooms</Text>
				</Pressable>
				<Pressable
					style={[styles.segmentBtn, activeSection === 'live' && styles.segmentBtnActive]}
					onPress={() => setActiveSection('live')}
				>
					<Text style={[styles.segmentText, activeSection === 'live' && styles.segmentTextActive]}>
						Live Room
					</Text>
				</Pressable>
				<Pressable
					style={[styles.segmentBtn, activeSection === 'leaderboard' && styles.segmentBtnActive]}
					onPress={() => setActiveSection('leaderboard')}
				>
					<Text style={[styles.segmentText, activeSection === 'leaderboard' && styles.segmentTextActive]}>
						Ranks
					</Text>
				</Pressable>
				<Pressable
					style={[styles.segmentBtn, activeSection === 'feed' && styles.segmentBtnActive]}
					onPress={() => setActiveSection('feed')}
				>
					<Text style={[styles.segmentText, activeSection === 'feed' && styles.segmentTextActive]}>Feed</Text>
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{activeSection === 'rooms' && (
					<View style={styles.roomsList}>
						<Text style={styles.sectionHeading}>Active Co-Focus Halls</Text>
						{STUDY_ROOMS.map((room) => (
							<Pressable key={room.id} style={styles.roomCard} onPress={() => handleEnterRoom(room)}>
								<View style={styles.roomTopRow}>
									<View style={styles.roomIcon}>
										<Ionicons name={room.icon} size={22} color={brand.colors.primary} />
									</View>
									<View style={styles.roomInfo}>
										<Text style={styles.roomTitle}>{room.name}</Text>
										<View style={styles.roomTagRow}>
											<View style={styles.roomTagBadge}>
												<Text style={styles.roomTagText}>{room.tag}</Text>
											</View>
											<Text style={styles.roomCount}>{room.onlineCount} studying now</Text>
										</View>
									</View>
									<Pressable style={styles.joinBtn} onPress={() => handleEnterRoom(room)}>
										<Text style={styles.joinBtnText}>Join</Text>
									</Pressable>
								</View>
								<Text style={styles.roomDesc}>{room.description}</Text>
							</Pressable>
						))}
					</View>
				)}

				{activeSection === 'live' && activeRoom && (
					<View style={styles.liveRoomView}>
						<View style={styles.liveHeaderCard}>
							<View style={styles.liveStatusRow}>
								<View style={styles.liveGreenDot} />
								<Text style={styles.liveRoomTitle}>{activeRoom.name}</Text>
							</View>
							<Text style={styles.liveRoomSubtitle}>
								{activeRoom.onlineCount} scholars focusing synchronously. Ambient mic is{' '}
								{liveRoomMuted ? 'muted' : 'active'}.
							</Text>
						</View>

						{/* Co-Focus Grid of Avatars */}
						<View style={styles.avatarGrid}>
							{['AS', 'MV', 'PP', 'AC (You)', 'DK', 'RK', 'JL', 'TS', 'NL'].map((initials, idx) => {
								const isUser = initials.includes('You')
								return (
									<View key={idx} style={[styles.coFocusUser, isUser && styles.coFocusUserActive]}>
										<View style={[styles.coFocusAvatar, isUser && styles.coFocusAvatarActive]}>
											<Text style={[styles.coFocusAvatarText, isUser && styles.coFocusAvatarTextActive]}>
												{initials.slice(0, 2)}
											</Text>
										</View>
										<Text style={styles.coFocusName} numberOfLines={1}>
											{initials}
										</Text>
										<View style={styles.coFocusTimerPill}>
											<Text style={styles.coFocusTimerText}>24:18</Text>
										</View>
									</View>
								)
							})}
						</View>

						{/* Room Controls */}
						<View style={styles.roomControlBar}>
							<Pressable
								style={[styles.controlIconBtn, !liveRoomMuted && styles.controlIconBtnActive]}
								onPress={() => setLiveRoomMuted((prev) => !prev)}
							>
								<Ionicons
									name={liveRoomMuted ? 'mic-off-outline' : 'mic-outline'}
									size={20}
									color={brand.colors.ink}
								/>
							</Pressable>
							<Pressable
								style={styles.cheerBtn}
								onPress={() => Alert.alert('High Five Sent', 'You sent focus encouragement to the room!')}
							>
								<Ionicons name="sparkles" size={16} color={brand.colors.ink} />
								<Text style={styles.cheerBtnText}>Send Motivation 🙌</Text>
							</Pressable>
							<Pressable style={styles.leaveRoomBtn} onPress={() => setActiveSection('rooms')}>
								<Text style={styles.leaveRoomText}>Leave</Text>
							</Pressable>
						</View>
					</View>
				)}

				{activeSection === 'leaderboard' && (
					<View style={styles.leaderboardSection}>
						<Text style={styles.sectionHeading}>Weekly Focus Honor Roll</Text>
						{LEADERBOARD_USERS.map((usr) => {
							const isUser = usr.rank === 4
							return (
								<View key={usr.rank} style={[styles.rankRow, isUser && styles.rankRowMe]}>
									<View style={styles.rankBadgeNumber}>
										<Text style={styles.rankNumText}>#{usr.rank}</Text>
									</View>
									<View style={styles.rankAvatar}>
										<Text style={styles.rankAvatarText}>{usr.avatar}</Text>
									</View>
									<View style={styles.rankUserInfo}>
										<Text style={[styles.rankUserName, isUser && { color: brand.colors.primary }]}>
											{usr.name}
										</Text>
										<Text style={styles.rankUserMeta}>🔥 {usr.streak}d streak • {usr.xp} XP</Text>
									</View>
									<Text style={styles.rankUserHours}>{usr.hours}</Text>
								</View>
							)
						})}
					</View>
				)}

				{activeSection === 'feed' && (
					<View style={styles.feedSection}>
						<Text style={styles.sectionHeading}>Mentor Strategy & Motivation</Text>
						{MENTOR_POSTS.map((post) => (
							<View key={post.id} style={styles.postCard}>
								<View style={styles.postAuthorRow}>
									<View style={styles.postAvatar}>
										<Ionicons name="school" size={18} color={brand.colors.primary} />
									</View>
									<View style={styles.postAuthorInfo}>
										<Text style={styles.postAuthorName}>{post.author}</Text>
										<Text style={styles.postAuthorBadge}>
											{post.badge} • {post.time}
										</Text>
									</View>
								</View>
								<Text style={styles.postContent}>{post.content}</Text>
								<View style={styles.postActions}>
									<Pressable
										style={styles.likeBtn}
										onPress={() => Alert.alert('Liked', 'Post saved to your bookmarks.')}
									>
										<Ionicons name="heart-outline" size={16} color={brand.colors.inkSoft} />
										<Text style={styles.likeCount}>{post.likes} Scholars</Text>
									</Pressable>
								</View>
							</View>
						))}
					</View>
				)}
			</ScrollView>
		</SafeAreaView>
	)
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: brand.colors.canvas
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 20,
		paddingTop: 8,
		paddingBottom: 10
	},
	headerTitle: {
		fontSize: 18,
		fontWeight: '800',
		color: brand.colors.ink
	},
	liveIndicatorPill: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 10,
		paddingVertical: 5,
		borderRadius: 999
	},
	liveGreenPulse: {
		width: 8,
		height: 8,
		borderRadius: 4,
		backgroundColor: brand.colors.primary
	},
	liveIndicatorText: {
		fontSize: 11,
		fontWeight: '800',
		color: brand.colors.ink
	},
	segmentedRow: {
		flexDirection: 'row',
		marginHorizontal: 20,
		marginVertical: 10,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 999,
		padding: 4
	},
	segmentBtn: {
		flex: 1,
		paddingVertical: 9,
		borderRadius: 999,
		alignItems: 'center'
	},
	segmentBtnActive: {
		backgroundColor: brand.colors.surface,
		...shadows.soft
	},
	segmentText: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	segmentTextActive: {
		color: brand.colors.ink
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 6,
		paddingBottom: 48,
		gap: 14
	},
	sectionHeading: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 4
	},
	roomsList: {
		gap: 12
	},
	roomCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		...shadows.soft
	},
	roomTopRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		marginBottom: 8
	},
	roomIcon: {
		width: 44,
		height: 44,
		borderRadius: 14,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	roomInfo: {
		flex: 1
	},
	roomTitle: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink
	},
	roomTagRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginTop: 3
	},
	roomTagBadge: {
		backgroundColor: brand.colors.canvas,
		paddingHorizontal: 8,
		paddingVertical: 2,
		borderRadius: 6
	},
	roomTagText: {
		fontSize: 10,
		fontWeight: '800',
		color: brand.colors.primary
	},
	roomCount: {
		fontSize: 11,
		color: brand.colors.inkSoft
	},
	joinBtn: {
		backgroundColor: brand.colors.primary,
		paddingHorizontal: 14,
		paddingVertical: 8,
		borderRadius: 12
	},
	joinBtnText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.ink
	},
	roomDesc: {
		fontSize: 12,
		lineHeight: 18,
		color: brand.colors.inkSoft
	},
	liveRoomView: {
		gap: 14
	},
	liveHeaderCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		...shadows.soft
	},
	liveStatusRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 4
	},
	liveGreenDot: {
		width: 8,
		height: 8,
		borderRadius: 4,
		backgroundColor: brand.colors.primary
	},
	liveRoomTitle: {
		fontSize: 16,
		fontWeight: '900',
		color: brand.colors.ink
	},
	liveRoomSubtitle: {
		fontSize: 12,
		color: brand.colors.inkSoft
	},
	avatarGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 10,
		justifyContent: 'space-between'
	},
	coFocusUser: {
		width: '30%',
		backgroundColor: brand.colors.surface,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 12,
		alignItems: 'center'
	},
	coFocusUserActive: {
		borderColor: brand.colors.primary,
		backgroundColor: 'rgba(45, 190, 142, 0.08)'
	},
	coFocusAvatar: {
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 6
	},
	coFocusAvatarActive: {
		backgroundColor: brand.colors.primary
	},
	coFocusAvatarText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.primary
	},
	coFocusAvatarTextActive: {
		color: brand.colors.ink
	},
	coFocusName: {
		fontSize: 11,
		fontWeight: '700',
		color: brand.colors.ink,
		marginBottom: 4
	},
	coFocusTimerPill: {
		backgroundColor: brand.colors.canvas,
		paddingHorizontal: 8,
		paddingVertical: 2,
		borderRadius: 6
	},
	coFocusTimerText: {
		fontSize: 10,
		fontWeight: '800',
		color: brand.colors.inkSoft
	},
	roomControlBar: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 12,
		...shadows.soft
	},
	controlIconBtn: {
		width: 44,
		height: 44,
		borderRadius: 14,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	controlIconBtnActive: {
		backgroundColor: brand.colors.primarySoft
	},
	cheerBtn: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: brand.colors.primary,
		borderRadius: 14,
		paddingVertical: 12
	},
	cheerBtnText: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.ink
	},
	leaveRoomBtn: {
		paddingHorizontal: 12,
		paddingVertical: 12
	},
	leaveRoomText: {
		fontSize: 13,
		fontWeight: '700',
		color: '#e74c3c'
	},
	leaderboardSection: {
		gap: 10
	},
	rankRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		backgroundColor: brand.colors.surface,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 14,
		...shadows.soft
	},
	rankRowMe: {
		borderColor: brand.colors.primary,
		backgroundColor: 'rgba(45, 190, 142, 0.08)'
	},
	rankBadgeNumber: {
		width: 32
	},
	rankNumText: {
		fontSize: 14,
		fontWeight: '900',
		color: brand.colors.inkSoft
	},
	rankAvatar: {
		width: 38,
		height: 38,
		borderRadius: 19,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	rankAvatarText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.ink
	},
	rankUserInfo: {
		flex: 1
	},
	rankUserName: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	rankUserMeta: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		marginTop: 2
	},
	rankUserHours: {
		fontSize: 16,
		fontWeight: '900',
		color: brand.colors.ink
	},
	feedSection: {
		gap: 12
	},
	postCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		...shadows.soft
	},
	postAuthorRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		marginBottom: 10
	},
	postAvatar: {
		width: 38,
		height: 38,
		borderRadius: 19,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	postAuthorInfo: {
		flex: 1
	},
	postAuthorName: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	postAuthorBadge: {
		fontSize: 11,
		color: brand.colors.primary,
		marginTop: 1
	},
	postContent: {
		fontSize: 13,
		lineHeight: 20,
		color: brand.colors.ink,
		marginBottom: 12
	},
	postActions: {
		borderTopWidth: 1,
		borderTopColor: brand.colors.border,
		paddingTop: 8
	},
	likeBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6
	},
	likeCount: {
		fontSize: 12,
		color: brand.colors.inkSoft,
		fontWeight: '600'
	}
})
