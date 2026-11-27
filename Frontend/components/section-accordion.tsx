import React, { useState, type ReactNode } from 'react'
import {
	Pressable,
	StyleSheet,
	Text,
	View,
	type StyleProp,
	type TextStyle,
	type ViewStyle
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'

import { brand } from '@/constants/brand'

type SectionAccordionProps = {
	title: string
	subtitle?: string
	children: ReactNode
	initialExpanded?: boolean
	containerStyle?: StyleProp<ViewStyle>
	headerStyle?: StyleProp<ViewStyle>
	contentStyle?: StyleProp<ViewStyle>
	titleStyle?: StyleProp<TextStyle>
	subtitleStyle?: StyleProp<TextStyle>
}

export function SectionAccordion({
	title,
	subtitle,
	children,
	initialExpanded = true,
	containerStyle,
	headerStyle,
	contentStyle,
	titleStyle,
	subtitleStyle
}: SectionAccordionProps) {
	const [expanded, setExpanded] = useState(initialExpanded)

	return (
		<View style={containerStyle}>
			<Pressable style={[styles.header, headerStyle]} onPress={() => setExpanded((prev) => !prev)}>
				<View style={styles.copy}>
					<Text style={[styles.title, titleStyle]}>{title}</Text>
					{subtitle ? <Text style={[styles.subtitle, subtitleStyle]}>{subtitle}</Text> : null}
				</View>
				<View style={styles.iconWrap}>
					<Ionicons
						name={expanded ? 'chevron-up' : 'chevron-down'}
						size={18}
						color={brand.colors.inkSoft}
					/>
				</View>
			</Pressable>
			{expanded ? <View style={contentStyle}>{children}</View> : null}
		</View>
	)
}

const styles = StyleSheet.create({
	header: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		justifyContent: 'space-between',
		gap: 12
	},
	copy: {
		flex: 1
	},
	title: {
		color: brand.colors.ink,
		fontSize: 18,
		fontWeight: '800',
		marginBottom: 2
	},
	subtitle: {
		color: brand.colors.inkSoft,
		fontSize: 13,
		lineHeight: 19
	},
	iconWrap: {
		width: 28,
		height: 28,
		borderRadius: 14,
		alignItems: 'center',
		justifyContent: 'center'
	}
})
