'use client';
import { editableProfile } from '@ezitutor/core';
import { useOwnProfile } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { PageTitle } from '@/components/dashboard';
import {
  AboutForm,
  AvailabilityForm,
  EducationForm,
  LanguagesForm,
  OfferingsForm,
  PhotoForm,
  TeachingForm,
} from '@/components/profile-forms';
import { Notice, QueryView } from '@/components/states';

export default function EditProfile() {
  const t = useTranslations('profileForm');
  const query = useOwnProfile();
  return (
    <>
      <PageTitle>{t('title')}</PageTitle>
      <QueryView query={query} rows={5}>
        {(live) => {
          const profile = editableProfile(live);
          return (
            <div className="max-w-2xl space-y-12">
              {live.status === 'APPROVED' && <Notice>{t('reviewNote')}</Notice>}
              <PhotoForm profile={profile} />
              <AboutForm profile={profile} />
              <EducationForm profile={profile} />
              <OfferingsForm profile={profile} />
              <TeachingForm profile={profile} />
              <AvailabilityForm profile={profile} />
              <LanguagesForm profile={profile} />
            </div>
          );
        }}
      </QueryView>
    </>
  );
}
