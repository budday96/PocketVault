import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable, Animated } from 'react-native';

const PinInput = ({ onComplete, pinLength = 6, error = false, onClear }) => {
  const [pin, setPin] = useState('');
  const inputRef = useRef(null);
  const shakeAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Auto focus saat component mount
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  }, []);

  useEffect(() => {
    if (error) {
      // Shake animation saat error
      Animated.sequence([
        Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnimation, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start();

      // Clear PIN setelah error
      setTimeout(() => {
        setPin('');
        if (onClear) onClear();
      }, 500);
    }
  }, [error]);

  const handleChange = (value) => {
    // Hanya terima angka
    const numericValue = value.replace(/[^0-9]/g, '');
    
    if (numericValue.length <= pinLength) {
      setPin(numericValue);
      
      // Trigger callback saat PIN lengkap
      if (numericValue.length === pinLength) {
        onComplete(numericValue);
      }
    }
  };

  const handleBoxPress = () => {
    inputRef.current?.focus();
  };

  const handleBackspace = () => {
    setPin(pin.slice(0, -1));
  };

  return (
    <View style={styles.container}>
      {/* Hidden input untuk keyboard */}
      <TextInput
        ref={inputRef}
        value={pin}
        onChangeText={handleChange}
        keyboardType="number-pad"
        maxLength={pinLength}
        secureTextEntry
        style={styles.hiddenInput}
        autoFocus
      />

      {/* PIN boxes */}
      <Animated.View 
        style={[
          styles.pinBoxContainer,
          { transform: [{ translateX: shakeAnimation }] }
        ]}
      >
        {[...Array(pinLength)].map((_, index) => (
          <Pressable
            key={index}
            onPress={handleBoxPress}
            style={[
              styles.pinBox,
              pin.length === index && styles.pinBoxActive,
              error && styles.pinBoxError,
            ]}
          >
            <View style={styles.pinDot}>
              {pin.length > index && <View style={styles.pinDotFilled} />}
            </View>
          </Pressable>
        ))}
      </Animated.View>

      {/* Number pad (optional - bisa juga pakai native keyboard) */}
      <View style={styles.numPad}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, 'back'].map((num, index) => (
          <Pressable
            key={index}
            style={({ pressed }) => [
              styles.numPadButton,
              num === '' && styles.numPadButtonEmpty,
              pressed && styles.numPadButtonPressed,
            ]}
            onPress={() => {
              if (num === 'back') {
                handleBackspace();
              } else if (num !== '') {
                handleChange(pin + num);
              }
            }}
            disabled={num === ''}
          >
            <Text style={styles.numPadButtonText}>
              {num === 'back' ? '⌫' : num}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    height: 0,
    width: 0,
  },
  pinBoxContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 40,
  },
  pinBox: {
    width: 50,
    height: 60,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 12,
    marginHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  pinBoxActive: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F8FF',
  },
  pinBoxError: {
    borderColor: '#FF3B30',
    backgroundColor: '#FFF0F0',
  },
  pinDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinDotFilled: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#007AFF',
  },
  numPad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 300,
    justifyContent: 'center',
  },
  numPadButton: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 8,
    backgroundColor: '#f5f5f5',
    borderRadius: 40,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  numPadButtonEmpty: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  numPadButtonPressed: {
    backgroundColor: '#e0e0e0',
  },
  numPadButtonText: {
    fontSize: 28,
    fontWeight: '500',
    color: '#333',
  },
});

export default PinInput;