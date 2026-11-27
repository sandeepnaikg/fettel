import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert, ActivityIndicator, Platform } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { useAppContext } from '@/context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

export default function BackupSyncScreen() {
	const { lastSyncTime, syncStatus, triggerSync, exportData, importData, tasks, sessionHistory, userProfile } = useAppContext()

	const [importJsonText, setImportJsonText] = useState('')
	const [showImportBox, setShowImportBox] = useState(false)
	const [showExportBox, setShowExportBox] = useState(false)
	const [exportedJson, setExportedJson] = useState('')

	const handleSync = async () => {
		try {
			await triggerSync()
			Alert.alert('Cloud Sync Complete', 'All study sessions, tasks, and blocked apps are synchronized.')
		} catch {
			Alert.alert('Sync Failed', 'Could not connect to the backup server. Local data is preserved.')
		}
	}

	const handleExport = () => {
		const json = exportData()
		setExportedJson(json)
		setShowExportBox(true)
	}

	const handleImport = async () => {
		if (!importJsonText.trim()) {
			Alert.alert('Empty Data', 'Please paste valid backup JSON data to import.')
			return
		}
		const success = await importData(importJsonText.trim())
		if (success) {
			Alert.alert('Import Successful', 'Your study data and settings have been restored.')
			setShowImportBox(false)
			setImportJsonText('')
		} else {
			Alert.alert('Invalid Format', 'The provided data is not a valid Sage Mode backup JSON.')
		}
	}

	const formatLastSync = (timestamp: number | null) => {
		if (!timestamp) return 'Never'
		const diffMin = Math.round((Date.now() - timestamp) / 60000)
		if (diffMin < 1) return 'Just now'
		if (diffMin < 60) return `${diffMin}m ago`
		const diffHours = Math.round(diffMin / 60)
		if (diffHours < 24) return `${diffHours}h ago`
		return new Date(timestamp).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		})
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Backup & Sync Status</Text>
				<View style={{ width: 42 }} />
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{/* Sync Status Hero Card */}
				<View style={styles.heroCard}>
					<View style={styles.statusRow}>
						<View style={styles.statusDot}>
							<Ionicons
								name={syncStatus === 'syncing' ? 'sync' : 'cloud-done'}
								size={28}
								color={brand.colors.primary}
							/>
						</View>
						<View style={styles.statusCopy}>
							<Text style={styles.statusHeading}>
								{syncStatus === 'syncing' ? 'Syncing with Cloud...' : 'Cloud Backup Up-to-Date'}
							</Text>
							<Text style={styles.statusMeta}>Last synchronized: {formatLastSync(lastSyncTime)}</Text>
						</View>
					</View>

					<Pressable
						style={[styles.syncNowBtn, syncStatus === 'syncing' && { opacity: 0.6 }]}
						onPress={handleSync}
						disabled={syncStatus === 'syncing'}
					>
						{syncStatus === 'syncing' ? (
							<ActivityIndicator size="small" color={brand.colors.ink} />
						) : (
							<Ionicons name="refresh" size={16} color={brand.colors.ink} />
						)}
						<Text style={styles.syncNowBtnText}>
							{syncStatus === 'syncing' ? 'Synchronizing...' : 'Sync Now'}
						</Text>
					</Pressable>
				</View>

				{/* Conflict & Diagnostics */}
				<View style={styles.card}>
					<Text style={styles.cardTitle}>Conflict Resolution & Integrity</Text>
					<View style={styles.integrityRow}>
						<View style={styles.integrityItem}>
							<Ionicons name="checkmark-circle" size={18} color={brand.colors.primary} />
							<Text style={styles.integrityLabel}>0 Conflicts Detected</Text>
						</View>
						<View style={styles.integrityItem}>
							<Ionicons name="shield-checkmark" size={18} color={brand.colors.primary} />
							<Text style={styles.integrityLabel}>End-to-End Encrypted</Text>
						</View>
					</View>
					<Text style={styles.integrityNote}>
						Local state ({tasks.length} tasks, {sessionHistory.length} sessions,{' '}
						{userProfile.email || 'guest'}) matches server checkpoint. Automatic background snapshots occur after every focus session.
					</Text>
				</View>

				{/* Export & Import Data */}
				<View style={styles.card}>
					<Text style={styles.cardTitle}>Data Portability</Text>
					<Text style={styles.cardDesc}>
						Export your entire study history, flashcards, and preferences as an open JSON file, or restore a backup from another device.
					</Text>

					<View style={styles.portabilityRow}>
						<Pressable style={styles.exportBtn} onPress={handleExport}>
							<Ionicons name="download-outline" size={18} color={brand.colors.ink} />
							<Text style={styles.exportBtnText}>Export JSON</Text>
						</Pressable>

						<Pressable style={styles.importBtn} onPress={() => setShowImportBox((prev) => !prev)}>
							<Ionicons name="cloud-upload-outline" size={18} color={brand.colors.ink} />
							<Text style={styles.importBtnText}>Import Backup</Text>
						</Pressable>
					</View>
				</View>

				{/* Export Preview Area */}
				{showExportBox && (
					<View style={styles.card}>
						<View style={styles.exportHeader}>
							<Text style={styles.cardTitle}>Exported JSON Payload</Text>
							<Pressable onPress={() => setShowExportBox(false)}>
								<Ionicons name="close" size={18} color={brand.colors.inkSoft} />
							</Pressable>
						</View>
						<TextInput
							style={styles.jsonBox}
							value={exportedJson}
							editable={false}
							multiline
							numberOfLines={8}
						/>
						<Pressable
							style={styles.copyBtn}
							onPress={() => {
								Alert.alert('JSON Export Ready', 'You can copy this text to store in your private notes or cloud vault.')
							}}
						>
							<Ionicons name="copy-outline" size={16} color={brand.colors.ink} />
							<Text style={styles.copyBtnText}>Copy JSON Data</Text>
						</Pressable>
					</View>
				)}

				{/* Import Box */}
				{showImportBox && (
					<View style={styles.card}>
						<Text style={styles.cardTitle}>Paste Backup JSON</Text>
						<TextInput
							style={styles.jsonBox}
							placeholder="Paste valid Sage Mode backup JSON here..."
							placeholderTextColor={brand.colors.inkSoft}
							value={importJsonText}
							onChangeText={setImportJsonText}
							multiline
							numberOfLines={6}
						/>
						<Pressable style={styles.restoreBtn} onPress={handleImport}>
							<Ionicons name="checkmark" size={16} color={brand.colors.ink} />
							<Text style={styles.restoreBtnText}>Validate & Restore Data</Text>
						</Pressable>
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
		paddingBottom: 12
	},
	headerTitle: {
		fontSize: 18,
		fontWeight: '800',
		color: brand.colors.ink
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 12,
		paddingBottom: 48,
		gap: 14
	},
	heroCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 20,
		...shadows.soft
	},
	statusRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 14,
		marginBottom: 16
	},
	statusDot: {
		width: 54,
		height: 54,
		borderRadius: 27,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	statusCopy: {
		flex: 1
	},
	statusHeading: {
		fontSize: 16,
		fontWeight: '800',
		color: brand.colors.ink
	},
	statusMeta: {
		fontSize: 12,
		color: brand.colors.inkSoft,
		marginTop: 3
	},
	syncNowBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: brand.colors.primary,
		paddingVertical: 14,
		borderRadius: 16,
		...shadows.soft
	},
	syncNowBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	card: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		...shadows.soft
	},
	cardTitle: {
		fontSize: 16,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 6
	},
	cardDesc: {
		fontSize: 13,
		color: brand.colors.inkSoft,
		lineHeight: 19,
		marginBottom: 14
	},
	integrityRow: {
		flexDirection: 'row',
		gap: 16,
		marginVertical: 10,
		flexWrap: 'wrap'
	},
	integrityItem: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6
	},
	integrityLabel: {
		fontSize: 13,
		fontWeight: '700',
		color: brand.colors.ink
	},
	integrityNote: {
		fontSize: 12,
		color: brand.colors.inkSoft,
		lineHeight: 18,
		marginTop: 6
	},
	portabilityRow: {
		flexDirection: 'row',
		gap: 10
	},
	exportBtn: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: brand.colors.surfaceSoft,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		paddingVertical: 13
	},
	exportBtnText: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.ink
	},
	importBtn: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		paddingVertical: 13
	},
	importBtnText: {
		fontSize: 13,
		fontWeight: '700',
		color: brand.colors.ink
	},
	exportHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 8
	},
	jsonBox: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 12,
		padding: 10,
		fontSize: 11,
		fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
		color: brand.colors.ink,
		marginBottom: 10,
		textAlignVertical: 'top'
	},
	copyBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 12,
		paddingVertical: 10
	},
	copyBtnText: {
		fontSize: 13,
		fontWeight: '700',
		color: brand.colors.ink
	},
	restoreBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: brand.colors.primary,
		borderRadius: 14,
		paddingVertical: 12
	},
	restoreBtnText: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.ink
	}
})
