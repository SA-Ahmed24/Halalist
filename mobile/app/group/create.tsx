import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { groupsService } from '../../services/groups';
import { GroupIcon } from '../../components/ui/Icons';

export default function CreateGroupScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; description?: string }>({});

  const validateForm = () => {
    const newErrors: typeof errors = {};

    if (!name.trim()) {
      newErrors.name = 'Group name is required';
    }

    if (name.trim().length > 100) {
      newErrors.name = 'Group name must be 100 characters or less';
    }

    if (description.length > 500) {
      newErrors.description = 'Description must be 500 characters or less';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreate = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      const group = await groupsService.createGroup({
        name: name.trim(),
        description: description.trim() || undefined,
      });

      Alert.alert('Success', 'Group created successfully!', [
        {
          text: 'OK',
          onPress: () => {
            router.replace(`/group/${group.id}`);
          },
        },
      ]);
    } catch (error) {
      console.error('Error creating group:', error);
      Alert.alert('Error', 'Failed to create group. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const dynamicStyles = createStyles(colors);

  return (
    <SafeAreaView style={dynamicStyles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={dynamicStyles.keyboardView}
      >
        <ScrollView style={dynamicStyles.content} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={dynamicStyles.header}>
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={dynamicStyles.backButton}>‹ Back</Text>
            </TouchableOpacity>
            <Text style={dynamicStyles.title}>Create Group</Text>
          </View>

          {/* Form */}
          <View style={dynamicStyles.form}>
            {/* Group Icon */}
            <View style={dynamicStyles.iconContainer}>
              <GroupIcon size={56} color={colors.primary} />
            </View>

            {/* Name Field */}
            <View style={dynamicStyles.fieldContainer}>
              <Text style={dynamicStyles.label}>Group Name</Text>
              <TextInput
                style={[dynamicStyles.input, errors.name && dynamicStyles.inputError]}
                placeholder="e.g., Downtown Foodies"
                placeholderTextColor={colors.textTertiary}
                value={name}
                onChangeText={setName}
                maxLength={100}
                editable={!loading}
              />
              {errors.name && (
                <Text style={dynamicStyles.errorText}>{errors.name}</Text>
              )}
              <Text style={dynamicStyles.charCount}>
                {name.length}/100
              </Text>
            </View>

            {/* Description Field */}
            <View style={dynamicStyles.fieldContainer}>
              <Text style={dynamicStyles.label}>Description (Optional)</Text>
              <TextInput
                style={[
                  dynamicStyles.input,
                  dynamicStyles.textArea,
                  errors.description && dynamicStyles.inputError,
                ]}
                placeholder="What's this group about?"
                placeholderTextColor={colors.textTertiary}
                value={description}
                onChangeText={setDescription}
                maxLength={500}
                multiline={true}
                numberOfLines={4}
                textAlignVertical="top"
                editable={!loading}
              />
              {errors.description && (
                <Text style={dynamicStyles.errorText}>{errors.description}</Text>
              )}
              <Text style={dynamicStyles.charCount}>
                {description.length}/500
              </Text>
            </View>

            {/* Info Box */}
            <View style={dynamicStyles.infoBox}>
              <Text style={dynamicStyles.infoLabel}>Info</Text>
              <Text style={dynamicStyles.infoText}>
                Invite friends after creating the group. You'll be the group owner.
              </Text>
            </View>
          </View>

          <View style={{ height: Spacing.xl }} />
        </ScrollView>

        {/* Create Button */}
        <View style={dynamicStyles.footer}>
          <TouchableOpacity
            style={[dynamicStyles.button, !name.trim() && dynamicStyles.buttonDisabled]}
            onPress={handleCreate}
            disabled={loading || !name.trim()}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <Text style={dynamicStyles.buttonText}>Create Group</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  backButton: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.primary,
    marginRight: Spacing.md,
  },
  title: {
    flex: 1,
    fontSize: 28,
    fontFamily: Fonts.outfit.bold,
    color: colors.text,
  },
  form: {
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    ...Shadows.md,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  fieldContainer: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.text,
    backgroundColor: colors.background,
  },
  inputError: {
    borderColor: colors.error,
  },
  textArea: {
    minHeight: 100,
    paddingTop: Spacing.md,
  },
  charCount: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textTertiary,
    marginTop: Spacing.xs,
    textAlign: 'right',
  },
  errorText: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.error,
    marginTop: Spacing.xs,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: colors.accentLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'flex-start',
  },
  infoLabel: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.primary,
    marginRight: Spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.dmSans.regular,
    color: colors.text,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    ...Shadows.md,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.surface,
  },
});
