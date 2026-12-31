'use client';
import type {
  AdminReportQuery,
  AdminTutorDetail,
  AdminTutorQuery,
  AdminUserQuery,
  CatalogType,
  CreateContactRequestInput,
  OwnTutorProfile,
  RequestListQuery,
  TutorDocument,
} from '@ezitutor/contracts';
import type { ApiClient } from '@ezitutor/api-client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi, useSession } from './session.js';

const HOUR = 60 * 60_000;

/* ---------- Lists ---------- */

type ListName = 'cities' | 'subjects' | 'classLevels' | 'languages';
export function useCatalog(name: ListName) {
  const api = useApi();
  return useQuery({
    queryKey: ['catalog', name],
    queryFn: () => api.catalog[name](),
    staleTime: HOUR,
  });
}
export function useAreas(citySlug: string | undefined) {
  const api = useApi();
  return useQuery({
    queryKey: ['catalog', 'areas', citySlug],
    queryFn: () => api.catalog.areas(citySlug),
    enabled: !!citySlug,
    staleTime: HOUR,
  });
}

/* ---------- Tutor ---------- */

export function useOwnProfile() {
  const api = useApi();
  return useQuery({ queryKey: ['tutor', 'profile'], queryFn: api.tutor.profile });
}
/** Runs any call that answers with the tutor's own profile and keeps the cached copy fresh. */
export function useProfileMutation<V>(run: (api: ApiClient, input: V) => Promise<OwnTutorProfile>) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: V) => run(api, input),
    onSuccess: (profile) => queryClient.setQueryData(['tutor', 'profile'], profile),
  });
}
export function useTutorPrivate() {
  const api = useApi();
  return useQuery({ queryKey: ['tutor', 'private'], queryFn: api.tutor.private });
}
export function useDocuments() {
  const api = useApi();
  return useQuery({ queryKey: ['tutor', 'documents'], queryFn: api.tutor.documents });
}
export function useDocumentMutation<V>(
  run: (api: ApiClient, input: V) => Promise<TutorDocument[]>,
) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: V) => run(api, input),
    onSuccess: (documents) => {
      queryClient.setQueryData(['tutor', 'documents'], documents);
      return queryClient.invalidateQueries({ queryKey: ['tutor', 'profile'] });
    },
  });
}
export function useTutorRequests(query: RequestListQuery) {
  const api = useApi();
  return useQuery({
    queryKey: ['tutor', 'requests', query],
    queryFn: () => api.tutor.requests(query),
    placeholderData: keepPreviousData,
  });
}
export function useAnswerRequest() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) =>
      accept ? api.tutor.accept(id) : api.tutor.decline(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['tutor', 'requests'] }),
  });
}

/* ---------- Parent ---------- */

const useIsParent = () => useSession().user?.role === 'PARENT';

export function useParentSettings() {
  const api = useApi();
  return useQuery({
    queryKey: ['parent', 'settings'],
    queryFn: api.parent.settings,
    enabled: useIsParent(),
  });
}
export function useUpdateParentSettings() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.parent.updateSettings,
    onSuccess: (settings) => {
      queryClient.setQueryData(['parent', 'settings'], settings);
      return queryClient.invalidateQueries({ queryKey: ['parent', 'requests'] });
    },
  });
}
export function useSavedTutors(page = 1, pageSize = 12) {
  const api = useApi();
  return useQuery({
    queryKey: ['parent', 'saved', page, pageSize],
    queryFn: () => api.parent.saved({ page, pageSize }),
    enabled: useIsParent(),
    placeholderData: keepPreviousData,
  });
}
export function useSaveTutor() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ tutorId, save }: { tutorId: string; save: boolean }) =>
      save ? api.parent.save(tutorId) : api.parent.unsave(tutorId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['parent', 'saved'] }),
  });
}
export function useParentRequests(query: RequestListQuery) {
  const api = useApi();
  return useQuery({
    queryKey: ['parent', 'requests', query],
    queryFn: () => api.parent.requests(query),
    enabled: useIsParent(),
    placeholderData: keepPreviousData,
  });
}
function useParentRequestMutation<V>(run: (api: ApiClient, input: V) => Promise<unknown>) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: V) => run(api, input),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['parent', 'requests'] }),
  });
}
export const useCreateRequest = () =>
  useParentRequestMutation((api, body: CreateContactRequestInput) =>
    api.parent.createRequest(body),
  );
export const useCancelRequest = () =>
  useParentRequestMutation((api, id: string) => api.parent.cancelRequest(id));
export const useSetSharing = () =>
  useParentRequestMutation((api, v: { id: string; share: boolean | null }) =>
    api.parent.setSharing(v.id, v.share),
  );

/* ---------- Admin ---------- */

export function useAdminStats() {
  const api = useApi();
  return useQuery({ queryKey: ['admin', 'stats'], queryFn: api.admin.stats });
}
export function useAdminTutors(query: AdminTutorQuery) {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'tutors', query],
    queryFn: () => api.admin.tutors(query),
    placeholderData: keepPreviousData,
  });
}
export function useAdminTutor(id: string) {
  const api = useApi();
  return useQuery({ queryKey: ['admin', 'tutor', id], queryFn: () => api.admin.tutor(id) });
}
export function useAdminTutorMutation<V>(
  id: string,
  run: (api: ApiClient, input: V) => Promise<AdminTutorDetail>,
) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: V) => run(api, input),
    onSuccess: (detail) => {
      queryClient.setQueryData(['admin', 'tutor', id], detail);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'tutors'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
    // The tutor may have changed the profile, so load it again.
    onError: () => queryClient.invalidateQueries({ queryKey: ['admin', 'tutor', id] }),
  });
}
export function useAdminReports(query: AdminReportQuery) {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'reports', query],
    queryFn: () => api.admin.reports(query),
    placeholderData: keepPreviousData,
  });
}
export function useAdminUsers(query: AdminUserQuery) {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'users', query],
    queryFn: () => api.admin.users(query),
    placeholderData: keepPreviousData,
  });
}
export function useAdminMessages(page: number) {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'messages', page],
    queryFn: () => api.admin.messages({ page }),
    placeholderData: keepPreviousData,
  });
}
export function useAuditLogs(page: number) {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'logs', page],
    queryFn: () => api.admin.auditLogs({ page }),
    placeholderData: keepPreviousData,
  });
}
export function useAdminCatalog(type: CatalogType) {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'catalog', type],
    queryFn: () => api.admin.catalog(type),
  });
}
/** For admin actions that change a list. Reloads all admin data and the public lists. */
export function useAdminMutation<V>(run: (api: ApiClient, input: V) => Promise<unknown>) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: V) => run(api, input),
    onSuccess: async () => {
      void queryClient.invalidateQueries({ queryKey: ['catalog'] });
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}
