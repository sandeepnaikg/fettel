import { Tabs } from 'expo-router'

import { WorkspaceAppearance } from '@/components/workspace-appearance'
import { WorkspaceTabBar } from '@/components/workspace-tab-bar'
import { workspaceColors as colors } from '@/constants/workspace-theme'

export default function TabLayout() {
	return (
		<WorkspaceAppearance.Provider value={true}>
			<Tabs
				tabBar={(props) => <WorkspaceTabBar {...props} />}
				screenOptions={{
					headerShown: false,
					sceneStyle: { backgroundColor: colors.canvas }
				}}
			>
				<Tabs.Screen name="dashboard" options={{ title: 'Dashboard' }} />
				<Tabs.Screen name="rhythms" options={{ title: 'Rhythm' }} />
				<Tabs.Screen name="apps" options={{ title: 'Apps' }} />
				<Tabs.Screen name="pomodoro" options={{ title: 'Pomodoro' }} />
				<Tabs.Screen name="stats" options={{ title: 'Stats' }} />
				<Tabs.Screen name="ai-chat" options={{ title: 'Tara' }} />
			</Tabs>
		</WorkspaceAppearance.Provider>
	)
}
