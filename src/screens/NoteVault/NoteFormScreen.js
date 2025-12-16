import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DatabaseService from '../../services/database';
import EncryptionService from '../../services/encryption';

const NoteFormScreen = ({ route, navigation }) => {
  const { mode, note } = route.params || { mode: 'add' };
  const isEditMode = mode === 'edit';

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  
  const contentInputRef = useRef(null);
  const autoSaveTimer = useRef(null);

  useEffect(() => {
    if (isEditMode && note) {
      setTitle(note.title);
      setContent(note.content);
    }

    // Set custom header buttons
    navigation.setOptions({
      headerLeft: () => (
        <Pressable onPress={handleBack} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
        </Pressable>
      ),
      headerRight: () => (
        <Pressable
          onPress={handleSave}
          style={styles.headerButton}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#007AFF" />
          ) : (
            <Text style={styles.saveButtonText}>Simpan</Text>
          )}
        </Pressable>
      ),
    });

    return () => {
      if (autoSaveTimer.current) {
        clearTimeout(autoSaveTimer.current);
      }
    };
  }, [title, content, loading]);

  useEffect(() => {
    if (isEditMode && (title !== note?.title || content !== note?.content)) {
      setHasChanges(true);
    }
  }, [title, content]);

  const handleBack = () => {
    if (hasChanges && (title.trim() || content.trim())) {
      Alert.alert(
        'Simpan Perubahan?',
        'Anda memiliki perubahan yang belum disimpan',
        [
          {
            text: 'Buang',
            style: 'destructive',
            onPress: () => navigation.goBack(),
          },
          {
            text: 'Simpan',
            onPress: handleSave,
          },
          {
            text: 'Batal',
            style: 'cancel',
          },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  const validateForm = () => {
    if (!title.trim() && !content.trim()) {
      Alert.alert('Error', 'Catatan tidak boleh kosong');
      return false;
    }
    if (!title.trim()) {
      Alert.alert('Error', 'Judul harus diisi');
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      // Encrypt data
      const encryptedTitle = await EncryptionService.encryptText(title.trim());
      const encryptedContent = await EncryptionService.encryptText(content.trim());

      const noteData = {
        title: encryptedTitle,
        content: encryptedContent,
      };

      if (isEditMode) {
        await DatabaseService.updateNote(note.id, noteData);
        Alert.alert('Sukses', 'Catatan berhasil diupdate', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      } else {
        await DatabaseService.createNote(noteData);
        Alert.alert('Sukses', 'Catatan berhasil disimpan', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      }

      setLoading(false);
      setHasChanges(false);
    } catch (error) {
      console.error('Error saving note:', error);
      setLoading(false);
      Alert.alert('Error', 'Gagal menyimpan catatan');
    }
  };

  const handleTitleChange = (text) => {
    setTitle(text);
    setHasChanges(true);
  };

  const handleContentChange = (text) => {
    setContent(text);
    setHasChanges(true);
  };

  const getWordCount = () => {
    if (!content.trim()) return 0;
    return content.trim().split(/\s+/).length;
  };

  const getCharCount = () => {
    return content.length;
  };

  const insertTimestamp = () => {
    const now = new Date();
    const timestamp = now.toLocaleString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const newContent = content + (content ? '\n\n' : '') + `📅 ${timestamp}\n`;
    setContent(newContent);
  };

  const insertSeparator = () => {
    const newContent = content + (content ? '\n\n' : '') + '─'.repeat(30) + '\n\n';
    setContent(newContent);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Title Input */}
          <TextInput
            style={styles.titleInput}
            placeholder="Judul Catatan"
            value={title}
            onChangeText={handleTitleChange}
            placeholderTextColor="#999"
            autoFocus={!isEditMode}
            returnKeyType="next"
            onSubmitEditing={() => contentInputRef.current?.focus()}
          />

          {/* Content Input */}
          <TextInput
            ref={contentInputRef}
            style={styles.contentInput}
            placeholder="Mulai menulis catatan Anda..."
            value={content}
            onChangeText={handleContentChange}
            placeholderTextColor="#999"
            multiline
            textAlignVertical="top"
          />
        </ScrollView>

        {/* Toolbar */}
        <View style={styles.toolbar}>
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Ionicons name="text-outline" size={16} color="#666" />
              <Text style={styles.statText}>{getWordCount()} kata</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="document-outline" size={16} color="#666" />
              <Text style={styles.statText}>{getCharCount()} karakter</Text>
            </View>
          </View>

          <View style={styles.toolbarButtons}>
            <Pressable style={styles.toolButton} onPress={insertTimestamp}>
              <Ionicons name="time-outline" size={20} color="#007AFF" />
            </Pressable>
            <Pressable style={styles.toolButton} onPress={insertSeparator}>
              <Ionicons name="remove-outline" size={20} color="#007AFF" />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  headerButton: {
    padding: 8,
    marginHorizontal: 8,
  },
  saveButtonText: {
    fontSize: 17,
    color: '#007AFF',
    fontWeight: '600',
  },
  titleInput: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    paddingVertical: 8,
  },
  contentInput: {
    fontSize: 17,
    color: '#333',
    lineHeight: 26,
    minHeight: 400,
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#f5f5f5',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#666',
  },
  toolbarButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  toolButton: {
    padding: 8,
  },
});

export default NoteFormScreen;