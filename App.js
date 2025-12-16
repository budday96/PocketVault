import 'react-native-get-random-values';
import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, View, StyleSheet } from 'react-native';

// Import Services
import DatabaseService from './src/services/database';
import PinManagerService from './src/services/pinManager';
import FileManagerService from './src/services/fileManager';

// Import Screens
import SetupPinScreen from './src/screens/SetupPinScreen';
import ConfirmPinScreen from './src/screens/ConfirmPinScreen';
import UnlockScreen from './src/screens/UnlockScreen';
import HomeScreen from './src/screens/HomeScreen';

// Import Account Vault Screens
import AccountListScreen from './src/screens/AccountVault/AccountListScreen';
import AccountFormScreen from './src/screens/AccountVault/AccountFormScreen';
import AccountDetailScreen from './src/screens/AccountVault/AccountDetailScreen';

// Import Note Vault Screens
import NoteListScreen from './src/screens/NoteVault/NoteListScreen';
import NoteFormScreen from './src/screens/NoteVault/NoteFormScreen';

// Import Image Vault Screens
import ImageListScreen from './src/screens/ImageVault/ImageListScreen';
import ImageViewScreen from './src/screens/ImageVault/ImageViewScreen';

// Import Video Vault Screens
import VideoListScreen from './src/screens/VideoVault/VideoListScreen';
import VideoPlayerScreen from './src/screens/VideoVault/VideoPlayerScreen';

// Import Document Vault Screens
import DocumentListScreen from './src/screens/DocumentVault/DocumentListScreen';
import DocumentViewScreen from './src/screens/DocumentVault/DocumentViewScreen';

// Import Settings Screens
import SettingsScreen from './src/screens/SettingsScreen';
import ChangePINScreen from './src/screens/ChangePINScreen';
import BackupRestoreScreen from './src/screens/BackupRestoreScreen';

// All features implemented!

const Stack = createNativeStackNavigator();

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [isPinSetup, setIsPinSetup] = useState(false);

  useEffect(() => {
    initializeApp();
  }, []);
  useEffect(() => {
  
}, []);


  const initializeApp = async () => {
    try {
      console.log('Initializing app...');

      // Initialize Database
      await DatabaseService.initDatabase();
      console.log('Database initialized');

      // Initialize File System
      await FileManagerService.initializeDirectories();
      console.log('File system initialized');

      // Request Permissions
      const permissions = await FileManagerService.requestPermissions();
      console.log('Permissions:', permissions);

      // Check if PIN is setup
      const pinSetup = await PinManagerService.isPinSetup();
      setIsPinSetup(pinSetup);
      console.log('PIN setup status:', pinSetup);

      setIsLoading(false);
    } catch (error) {
      console.error('Error initializing app:', error);
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
        initialRouteName={isPinSetup ? 'Unlock' : 'SetupPin'}
      >
        {/* Auth Screens */}
        <Stack.Screen name="SetupPin" component={SetupPinScreen} />
        <Stack.Screen name="ConfirmPin" component={ConfirmPinScreen} />
        <Stack.Screen name="Unlock" component={UnlockScreen} />

        {/* Main Screens */}
        <Stack.Screen 
          name="Home" 
          component={HomeScreen}
          options={{
            gestureEnabled: false, // Prevent back gesture
          }}
        />

        {/* Vault Feature Screens */}
        <Stack.Screen 
          name="AccountList" 
          component={AccountListScreen}
          options={{
            headerShown: true,
            title: 'Account Vault',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen 
          name="AccountForm" 
          component={AccountFormScreen}
          options={{
            headerShown: true,
            title: 'Account Form',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen 
          name="AccountDetail" 
          component={AccountDetailScreen}
          options={{
            headerShown: true,
            title: 'Detail Account',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen 
          name="NoteList" 
          component={NoteListScreen}
          options={{
            headerShown: true,
            title: 'Note Vault',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen 
          name="NoteForm" 
          component={NoteFormScreen}
          options={{
            headerShown: true,
            title: 'Note Form',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen 
          name="ImageList" 
          component={ImageListScreen}
          options={{
            headerShown: true,
            title: 'Image Vault',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen 
          name="ImageView" 
          component={ImageViewScreen}
          options={{
            headerShown: false,
            title: 'View Image',
          }}
        />
        <Stack.Screen 
          name="VideoList" 
          component={VideoListScreen}
          options={{
            headerShown: true,
            title: 'Video Vault',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen 
          name="VideoPlayer" 
          component={VideoPlayerScreen}
          options={{
            headerShown: false,
            title: 'Video Player',
          }}
        />
        <Stack.Screen 
          name="DocumentList" 
          component={DocumentListScreen}
          options={{
            headerShown: true,
            title: 'Document Vault',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen 
          name="DocumentView" 
          component={DocumentViewScreen}
          options={{
            headerShown: true,
            title: 'Document View',
            headerBackTitle: 'Back',
          }}
        />

        {/* Settings Screens */}
        <Stack.Screen 
          name="Settings" 
          component={SettingsScreen}
          options={{
            headerShown: true,
            title: 'Pengaturan',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen 
          name="ChangePIN" 
          component={ChangePINScreen}
          options={{
            headerShown: true,
            title: 'Ganti PIN Master',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen 
          name="BackupRestore" 
          component={BackupRestoreScreen}
          options={{
            headerShown: true,
            title: 'Backup & Restore',
            headerBackTitle: 'Back',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
});