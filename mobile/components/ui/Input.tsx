import React from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TextInputProps,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  required?: boolean;
  containerStyle?: ViewStyle;
}

const Input = React.forwardRef<TextInput, InputProps>(
  ({ label, error, required = false, containerStyle, style, ...props }, ref) => {
    const { colors } = useTheme();
    const [isFocused, setIsFocused] = React.useState(false);

    const inputStyle: TextStyle = {
      fontSize: 16,
      fontFamily: 'DMSans-Regular',
      color: colors.text,
      paddingVertical: 12,
      paddingHorizontal: 12,
      backgroundColor: colors.inputBg,
      borderWidth: 1.5,
      borderRadius: 12,
      borderColor: error
        ? colors.errorText
        : isFocused
          ? colors.inputFocusBorder
          : colors.inputBorder,
    };

    return (
      <View style={[{ marginBottom: 12 }, containerStyle]}>
        {label && (
          <Text
            style={{
              fontSize: 14,
              fontFamily: 'DMSans-SemiBold',
              color: colors.text,
              marginBottom: 8,
            }}
          >
            {label}
            {required && (
              <Text style={{ color: colors.error }}> *</Text>
            )}
          </Text>
        )}
        <TextInput
          ref={ref}
          style={[inputStyle, style]}
          placeholderTextColor={colors.inputPlaceholder}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          {...props}
        />
        {error && (
          <Text
            style={{
              fontSize: 12,
              fontFamily: 'DMSans-Regular',
              color: colors.errorText,
              marginTop: 8,
            }}
          >
            {error}
          </Text>
        )}
      </View>
    );
  }
);

Input.displayName = 'Input';

export default Input;
