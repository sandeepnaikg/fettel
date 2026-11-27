import * as React from 'react';
import 'react-native';

declare module 'react-native' {
  // Force React 19 to recognize standard RN components as valid JSX elements
  export class View extends React.Component<ViewProps> {}
  export class Text extends React.Component<TextProps> {}
  export class Image extends React.Component<ImageProps> {}
  export class ScrollView extends React.Component<ScrollViewProps> {}
  export class TextInput extends React.Component<TextInputProps> {}
  
  export interface ViewProps {
    children?: React.ReactNode;
  }
  export interface TextProps {
    children?: React.ReactNode;
  }
}

declare module 'react-native-safe-area-context' {
  import { ViewProps } from 'react-native';
  export interface SafeAreaViewProps extends ViewProps {
    children?: React.ReactNode;
  }
  export class SafeAreaView extends React.Component<SafeAreaViewProps> {}
}

declare module '@react-navigation/native' {
  export const DarkTheme: any;
  export const DefaultTheme: any;
  export const ThemeProvider: any;
}

declare module 'expo-router' {
  export const Stack: any;
  export const Tabs: any;
  export const router: any;
  export const useRouter: () => any;
  export const useLocalSearchParams: () => any;
}
