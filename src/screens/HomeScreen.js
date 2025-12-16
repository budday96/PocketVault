import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const HomeScreen = ({ navigation }) => {
  const vaultFeatures = [
    {
      id: 'accounts',
      title: 'Account Vault',
      description: 'Simpan username & password',
      icon: 'key',
      color: '#007AFF',
      route: 'AccountList',
    },
    {
      id: 'notes',
      title: 'Note Vault',
      description: 'Catatan pribadi terenkripsi',
      icon: 'document-text',
      color: '#34C759',
      route: 'NoteList',
    },
    {
      id: 'images',
      title: 'Image Vault',
      description: 'Galeri foto tersembunyi',
      icon: 'image',
      color: '#FF9500',
      route: 'ImageList',
    },
    {
      id: 'videos',
      title: 'Video Vault',
      description: 'Video pribadi aman',
      icon: 'videocam',
      color: '#FF3B30',
      route: 'VideoList',
    },
    {
      id: 'documents',
      title: 'Document Vault',
      description: 'PDF, Word, Excel terlindungi',
      icon: 'folder',
      color: '#5856D6',
      route: 'DocumentList',
    },
  ];

  const handleFeaturePress = (route) => {
    navigation.navigate(route);
  };

  const handleSettings = () => {
    navigation.navigate('Settings');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Selamat Datang</Text>
          <Text style={styles.title}>Pocket Vault</Text>
        </View>
        <Pressable onPress={handleSettings} style={styles.settingsButton}>
          <Ionicons name="settings-outline" size={28} color="#333" />
        </Pressable>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {/* Security Info Card */}
        <View style={styles.infoCard}>
          <Ionicons name="shield-checkmark" size={40} color="#34C759" />
          <Text style={styles.infoTitle}>Data Anda Aman</Text>
          <Text style={styles.infoText}>
            Semua data terenkripsi dengan AES-256
          </Text>
        </View>

        {/* Vault Features */}
        <Text style={styles.sectionTitle}>Vault Features</Text>
        <View style={styles.featuresGrid}>
          {vaultFeatures.map((feature) => (
            <Pressable
              key={feature.id}
              style={({ pressed }) => [
                styles.featureCard,
                pressed && styles.featureCardPressed,
              ]}
              onPress={() => handleFeaturePress(feature.route)}
            >
              <View style={[styles.featureIconContainer, { backgroundColor: feature.color }]}>
                <Ionicons name={feature.icon} size={32} color="#fff" />
              </View>
              <Text style={styles.featureTitle}>{feature.title}</Text>
              <Text style={styles.featureDescription}>{feature.description}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  greeting: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  settingsButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 12,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  featuresGrid: {
    gap: 16,
    marginBottom: 32,
  },
  featureCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  featureCardPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  featureIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  featureDescription: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
    flex: 1,
  },
});

export default HomeScreen;