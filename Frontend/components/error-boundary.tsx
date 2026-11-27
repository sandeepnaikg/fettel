import React, { Component, ErrorInfo, ReactNode } from 'react'
import { View, Text, StyleSheet, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'

interface Props {
	children: ReactNode
	fallback?: ReactNode
}

interface State {
	hasError: boolean
	error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
	public state: State = {
		hasError: false,
		error: null
	}

	public static getDerivedStateFromError(error: Error): State {
		return { hasError: true, error }
	}

	public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
		console.error('Uncaught error in component tree:', error, errorInfo)
	}

	private handleReset = () => {
		this.setState({ hasError: false, error: null })
	}

	public render() {
		if (this.state.hasError) {
			if (this.props.fallback) {
				return this.props.fallback
			}

			return (
				<View style={styles.container}>
					<View style={styles.iconCircle}>
						<Ionicons name="refresh-circle-outline" size={44} color="#e74c3c" />
					</View>
					<Text style={styles.title}>Something unexpected occurred</Text>
					<Text style={styles.subtitle}>
						Sage Mode caught a temporary UI glitch. Your study data and streaks remain safe.
					</Text>
					{this.state.error?.message ? (
						<View style={styles.errorBox}>
							<Text style={styles.errorText} numberOfLines={3}>
								{this.state.error.message}
							</Text>
						</View>
					) : null}
					<Pressable style={styles.reloadBtn} onPress={this.handleReset}>
						<Ionicons name="reload" size={16} color={brand.colors.ink} />
						<Text style={styles.reloadBtnText}>Reload Component</Text>
					</Pressable>
				</View>
			)
		}

		return this.props.children
	}
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		padding: 24,
		backgroundColor: brand.colors.canvas
	},
	iconCircle: {
		width: 72,
		height: 72,
		borderRadius: 36,
		backgroundColor: 'rgba(231, 76, 60, 0.12)',
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 16
	},
	title: {
		fontSize: 18,
		fontWeight: '800',
		color: brand.colors.ink,
		textAlign: 'center',
		marginBottom: 8
	},
	subtitle: {
		fontSize: 14,
		color: brand.colors.inkSoft,
		textAlign: 'center',
		lineHeight: 20,
		maxWidth: 280,
		marginBottom: 16
	},
	errorBox: {
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 12,
		padding: 12,
		maxWidth: 320,
		marginBottom: 20
	},
	errorText: {
		fontSize: 12,
		color: '#c0392b',
		fontFamily: 'monospace'
	},
	reloadBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		backgroundColor: brand.colors.primary,
		paddingHorizontal: 20,
		paddingVertical: 12,
		borderRadius: 999,
		...shadows.soft
	},
	reloadBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	}
})

