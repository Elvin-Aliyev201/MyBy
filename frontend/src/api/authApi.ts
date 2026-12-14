import { apiClient } from '@/lib/api';
import type { AuthResponse, UserProfileResponse } from '@/types/api';

export const authApi = {
  async register(payload: {
    email: string;
    password: string;
    fullName: string;
  }): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/api/v1/auth/register', payload);
    return data;
  },

  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/api/v1/auth/login', payload);
    return data;
  },

  async refresh(refreshToken: string): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/api/v1/auth/refresh', {
      refreshToken,
    });
    return data;
  },

  async logout(refreshToken: string): Promise<void> {
    await apiClient.post('/api/v1/auth/logout', { refreshToken });
  },

  async getMe(): Promise<UserProfileResponse> {
    const { data } = await apiClient.get<UserProfileResponse>('/api/v1/auth/me');
    return data;
  },

  async updateProfile(payload: {
    fullName: string;
    avatarUrl?: string | null;
  }): Promise<UserProfileResponse> {
    const { data } = await apiClient.put<UserProfileResponse>('/api/v1/auth/me', payload);
    return data;
  },

  async uploadAvatar(file: File): Promise<{ url: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post<{ url: string }>(
      '/api/v1/auth/me/avatar',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    return data;
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<void> {
    await apiClient.post('/api/v1/auth/change-password', payload);
  },
};
