export const isAcceptedMember = (membership) => membership?.status === 'accepted';
export const isPendingMember = (membership) => membership?.status === 'pending';
export const isBannedMember = (membership) => membership?.status === 'banned';

export const isOwner = (membership) =>
  isAcceptedMember(membership) && membership?.role === 'owner';

export const isAdminOrOwner = (membership) =>
  isAcceptedMember(membership) && ['owner', 'admin'].includes(membership?.role);

export const isModeratorOrAbove = (membership) =>
  isAcceptedMember(membership) && ['owner', 'admin', 'moderator'].includes(membership?.role);
