import {
  apiPost,
} from './api';
import {
  QuickPickRequest,
  GroupQuickPickRequest,
  QuickPickResult,
  GroupQuickPickResult,
} from '../types/quickpick';

const QUICKPICK_SOLO_ENDPOINT = 'quick-pick/';
const QUICKPICK_GROUP_ENDPOINT = 'quick-pick/group/';

/**
 * Get solo quick pick recommendations
 */
export const getSoloQuickPick = async (
  request: QuickPickRequest
): Promise<QuickPickResult[]> => {
  return apiPost<QuickPickResult[]>(QUICKPICK_SOLO_ENDPOINT, request);
};

/**
 * Get group quick pick recommendations
 */
export const getGroupQuickPick = async (
  request: GroupQuickPickRequest
): Promise<GroupQuickPickResult[]> => {
  return apiPost<GroupQuickPickResult[]>(QUICKPICK_GROUP_ENDPOINT, request);
};
