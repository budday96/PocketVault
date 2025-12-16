import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import DatabaseService from '../../services/database';
import EncryptionService from '../../services/encryption';

const AccountListScreen = ({ navigation }) => {
  const [accounts, setAccounts] = useState([]);
  const [filteredAccounts, setFilteredAccounts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadAccounts();
    }, [])
  );

  const loadAccounts = async () => {
    try {
      setLoading(true);
      const data = await DatabaseService.getAccounts();
      
      // Decrypt data
      const decryptedAccounts = await Promise.all(
        data.map(async (account) => ({
          ...account,
          username: await EncryptionService.decryptText(account.username),
          password: await EncryptionService.decryptText(account.password),
          note: account.note ? await EncryptionService.decryptText(account.note) : '',
        }))
      );
      
      setAccounts(decryptedAccounts);
      setFilteredAccounts(decryptedAccounts);
      setLoading(false);
    } catch (error) {
      console.error('Error loading accounts:', error);
      setLoading(false);
      Alert.alert('Error', 'Gagal memuat data akun');
    }
  };

  const handleSearch = (text) => {
    setSearchQuery(text);
    
    if (text.trim() === '') {
      setFilteredAccounts(accounts);
    } else {
      const filtered = accounts.filter(
        (account) =>
          account.site_name.toLowerCase().includes(text.toLowerCase()) ||
          account.username.toLowerCase().includes(text.toLowerCase())
      );
      setFilteredAccounts(filtered);
    }
  };

  const handleDeleteAccount = (account) => {
    Alert.alert(
      'Hapus Akun',
      `Anda yakin ingin menghapus akun ${account.site_name}?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.deleteAccount(account.id);
              loadAccounts();
              Alert.alert('Sukses', 'Akun berhasil dihapus');
            } catch (error) {
              console.error('Error deleting account:', error);
              Alert.alert('Error', 'Gagal menghapus akun');
            }
          },
        },
      ]
    );
  };

  const handleAddAccount = () => {
    navigation.navigate('AccountForm', { mode: 'add' });
  };

  const handleEditAccount = (account) => {
    navigation.navigate('AccountForm', { mode: 'edit', account });
  };

  const groupAccountsBySite = () => {
    const grouped = {};
    
    filteredAccounts.forEach((account) => {
      if (!grouped[account.site_name]) {
        grouped[account.site_name] = [];
      }
      grouped[account.site_name].push(account);
    });
    
    return Object.entries(grouped).map(([siteName, siteAccounts]) => ({
      siteName,
      accounts: siteAccounts,
    }));
  };

  const renderAccountItem = ({ item }) => {
    const { siteName, accounts: siteAccounts } = item;
    
    return (
      <View style={styles.siteContainer}>
        <View style={styles.siteHeader}>
          <View style={styles.siteIconContainer}>
            <Ionicons name="globe-outline" size={24} color="#007AFF" />
          </View>
          <View style={styles.siteInfo}>
            <Text style={styles.siteName}>{siteName}</Text>
            <Text style={styles.accountCount}>
              {siteAccounts.length} {siteAccounts.length === 1 ? 'akun' : 'akun'}
            </Text>
          </View>
        </View>
        
        {siteAccounts.map((account, index) => (
          <View key={account.id} style={styles.accountItem}>
            <Pressable
              style={styles.accountInfo}
              onPress={() => navigation.navigate('AccountDetail', { account })}
            >
              <Ionicons name="person-circle-outline" size={20} color="#666" />
              <Text style={styles.username}>{account.username}</Text>
            </Pressable>
            
            <View style={styles.accountActions}>
              <Pressable
                style={styles.actionButton}
                onPress={() => handleEditAccount(account)}
              >
                <Ionicons name="pencil" size={18} color="#007AFF" />
              </Pressable>
              <Pressable
                style={styles.actionButton}
                onPress={() => handleDeleteAccount(account)}
              >
                <Ionicons name="trash" size={18} color="#FF3B30" />
              </Pressable>
            </View>
          </View>
        ))}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Memuat data...</Text>
      </View>
    );
  }

  const groupedAccounts = groupAccountsBySite();

  return (
    <SafeAreaView style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari akun atau website..."
          value={searchQuery}
          onChangeText={handleSearch}
          placeholderTextColor="#999"
        />
        {searchQuery !== '' && (
          <Pressable onPress={() => handleSearch('')}>
            <Ionicons name="close-circle" size={20} color="#999" />
          </Pressable>
        )}
      </View>

      {/* Account List */}
      {groupedAccounts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="key-outline" size={80} color="#ccc" />
          <Text style={styles.emptyTitle}>Belum Ada Akun</Text>
          <Text style={styles.emptyText}>
            Tambah akun pertama Anda dengan menekan tombol + di bawah
          </Text>
        </View>
      ) : (
        <FlatList
          data={groupedAccounts}
          renderItem={renderAccountItem}
          keyExtractor={(item) => item.siteName}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Add Button */}
      <Pressable style={styles.addButton} onPress={handleAddAccount}>
        <Ionicons name="add" size={32} color="#fff" />
      </Pressable>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  listContent: {
    padding: 16,
  },
  siteContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  siteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  siteIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F0F8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  siteInfo: {
    flex: 1,
  },
  siteName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  accountCount: {
    fontSize: 14,
    color: '#999',
  },
  accountItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  accountInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  username: {
    marginLeft: 8,
    fontSize: 16,
    color: '#333',
  },
  accountActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    padding: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  addButton: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});

export default AccountListScreen;