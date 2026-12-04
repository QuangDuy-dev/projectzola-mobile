// ==========================================
// 1. COMMON / API TYPES
// ==========================================

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  errors?: string[];
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CursorPagedResult<T> {
  items: T[];
  nextCursor?: string | null;
  hasMore: boolean;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export interface ReactNativeFile {
  uri: string;
  name?: string;
  type?: string;
}

export type UploadableFile = File | Blob | ReactNativeFile;

// ==========================================
// 2. AUTH & USER TYPES
// ==========================================

export type UserRole = 'User' | 'ShopOwner' | 'Shipper' | 'Admin';

export interface UserInfoDto {
  id: string;
  username: string;
  email: string;
  displayName: string;
  avatarUrl?: string | null;
  bio?: string | null;
  role: UserRole;
}

export interface AuthResponse {
  accessToken: string;
  expiration: string;
  user: UserInfoDto;
  refreshToken?: string | null;
  refreshTokenExpiration?: string | null;
  sessionId?: string | null;
}

export interface UserSessionDto {
  id: string;
  deviceInfo: string;
  ipAddress?: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export type FriendshipStatus = 'None' | 'PendingSent' | 'PendingReceived' | 'Accepted';

export interface UserDto {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  bio?: string | null;
  role: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  friendCount?: number;
  isFollowing?: boolean;
  friendshipStatus?: FriendshipStatus;
  friendRequestId?: string | null;
  createdAt?: string;
}

export interface PublicUserProfileDto {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  bio?: string | null;
  followerCount: number;
  followingCount: number;
  postCount: number;
  friendCount?: number;
  isFollowing: boolean;
  friendshipStatus?: FriendshipStatus;
  friendRequestId?: string | null;
  createdAt: string;
}

export interface FriendUserSummaryDto {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  bio?: string | null;
}

export interface FriendDto {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  bio?: string | null;
  friendCount: number;
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
  friendshipStatus: FriendshipStatus;
  friendRequestId?: string | null;
  acceptedAt?: string | null;
  createdAt: string;
}

export interface FriendRequestDto {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: 'Pending' | 'Accepted' | string;
  friendshipStatus?: FriendshipStatus;
  createdAt: string;
  acceptedAt?: string | null;
  user?: FriendUserSummaryDto | null;
}

export interface UpdateUserRequest {
  displayName?: string;
  bio?: string;
}

// ==========================================
// 3. POSTS & FEED
// ==========================================

export interface PostMediaDto {
  id: string;
  url: string;
  mediaType: 'Image' | 'Video' | string;
  displayOrder: number;
  thumbnailUrl?: string | null;
  width?: number | null;
  height?: number | null;
  durationSeconds?: number | null;
}

export interface PostDto {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  userAvatarUrl?: string | null;
  authorName?: string;
  authorAvatarUrl?: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
  media: PostMediaDto[];
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
  currentUserReaction?: string | null; // "Like" | "Dislike" | null
}

export interface FeedAuthorDto {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
}

export interface FeedMediaDto {
  id: string;
  url: string;
  mediaType: string; // "Image" | "Video"
  displayOrder: number;
  thumbnailUrl?: string | null;
  width?: number | null;
  height?: number | null;
  durationSeconds?: number | null;
}

export interface FeedPostDto {
  id: string;
  author: FeedAuthorDto;
  content: string;
  createdAt: string;
  editedAt?: string | null;
  media: FeedMediaDto[];
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
  currentUserReaction?: string | null;
  isFollowingAuthor?: boolean;
  // Backward compatibility convenience aliases
  userId?: string;
  authorName?: string;
  authorAvatarUrl?: string | null;
}

export interface CreatePostRequest {
  content: string;
}

export interface UpdatePostRequest {
  content: string;
}

export interface ReactionRequest {
  type: 'Like' | 'Dislike';
}

// ==========================================
// 4. COMMENTS
// ==========================================

export interface CommentDto {
  id: string;
  postId: string;
  userId: string;
  username: string;
  displayName: string;
  userAvatarUrl?: string | null;
  parentCommentId?: string | null;
  content: string;
  replyCount?: number;
  createdAt: string;
  updatedAt: string;
  // Backward compatibility convenience aliases
  authorName?: string;
  authorAvatarUrl?: string | null;
}

export interface CreateCommentRequest {
  content: string;
}

export interface UpdateCommentRequest {
  content: string;
}

// ==========================================
// 5. CHAT & REALTIME
// ==========================================

export type ConversationType = 'Direct' | 'Group' | string;
export type MemberRole = 'Member' | 'Admin' | 'Owner' | string;
export type MessageType = 'Text' | 'Image' | 'Video' | 'Voice' | 'Poll' | 'System' | string;
export type AttachmentType = 'Image' | 'Video' | 'Audio' | string;
export type JoinRequestStatus = 'Pending' | 'Approved' | 'Rejected' | string;

export interface ConversationMemberDto {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  lastReadAt?: string | null;
  role?: MemberRole;
  nickname?: string | null;
  mutedUntil?: string | null;
  isOnline?: boolean;
  lastSeenAt?: string | null;
}

export interface MessageAttachmentDto {
  id: string;
  attachmentType: AttachmentType;
  storageUrl: string;
  thumbnailUrl?: string | null;
  mimeType: string;
  originalFileName?: string | null;
  fileSizeBytes: number;
  durationSeconds?: number | null;
  waveformJson?: string | null;
  width?: number | null;
  height?: number | null;
  sortOrder: number;
}

export interface MessageReactionSummaryDto {
  emoji: string;
  count: number;
  userIds: string[];
  reactedByCurrentUser: boolean;
}

export interface ReplyMessagePreviewDto {
  id: string;
  senderId: string;
  senderUsername: string;
  senderDisplayName: string;
  type: MessageType;
  content: string;
  isDeleted: boolean;
  thumbnailUrl?: string | null;
}

export interface ChatPollOptionDto {
  id: string;
  text: string;
  sortOrder: number;
  voteCount: number;
  votedByCurrentUser: boolean;
  voterIds: string[];
}

export interface ChatPollDto {
  id: string;
  conversationId: string;
  messageId?: string | null;
  createdById: string;
  createdByDisplayName: string;
  question: string;
  allowMultipleChoices: boolean;
  isAnonymous: boolean;
  isClosed: boolean;
  expiresAt?: string | null;
  closedAt?: string | null;
  createdAt: string;
  totalVotes: number;
  totalVoters: number;
  options: ChatPollOptionDto[];
}

export interface MessageDto {
  id: string;
  conversationId: string;
  senderId: string;
  senderUsername: string;
  senderDisplayName: string;
  type?: MessageType;
  content: string;
  clientMessageId?: string | null;
  isDeleted: boolean;
  createdAt: string;
  editedAt?: string | null;
  replyToMessageId?: string | null;
  replyTo?: ReplyMessagePreviewDto | null;
  mentionedUserIds?: string[];
  mentionAll?: boolean;
  isPinned?: boolean;
  pinnedById?: string | null;
  pinnedAt?: string | null;
  isAutoReply?: boolean;
  attachments?: MessageAttachmentDto[];
  reactions?: MessageReactionSummaryDto[];
  poll?: ChatPollDto | null;
}

export interface ConversationDto {
  id: string;
  type?: ConversationType;
  name?: string | null;
  avatarUrl?: string | null;
  createdById?: string | null;
  inviteCode?: string | null;
  isInviteLinkEnabled?: boolean;
  requireJoinApproval?: boolean;
  onlyAdminsCanSend?: boolean;
  isDisbanded?: boolean;
  pinnedCount?: number;
  mutedUntil?: string | null;
  currentUserRole?: MemberRole | null;
  isFriend?: boolean;
  friendshipStatus?: FriendshipStatus;
  friendRequestId?: string | null;
  members: ConversationMemberDto[];
  lastMessage?: MessageDto | null;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface GroupJoinRequestDto {
  id: string;
  conversationId: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  requestedById?: string | null;
  requestedByDisplayName?: string | null;
  status: JoinRequestStatus;
  reviewedById?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface GroupEventDto {
  conversationId: string;
  eventType: string;
  actorUserId: string;
  affectedUserIds: string[];
  conversation?: ConversationDto | null;
  joinRequest?: GroupJoinRequestDto | null;
  systemMessage?: MessageDto | null;
  timestamp: string;
}

export interface MessageReactionEventDto {
  conversationId: string;
  messageId: string;
  userId: string;
  emoji: string;
  added: boolean;
  reactions: MessageReactionSummaryDto[];
}

export interface MessagePinEventDto {
  conversationId: string;
  messageId: string;
  isPinned: boolean;
  pinnedById?: string | null;
  pinnedAt?: string | null;
  message?: MessageDto | null;
}

export interface PollUpdatedEventDto {
  conversationId: string;
  messageId?: string | null;
  poll: ChatPollDto;
}

export interface GroupInvitePreviewDto {
  conversationId: string;
  name: string;
  avatarUrl?: string | null;
  memberCount: number;
  requireJoinApproval: boolean;
  isAlreadyMember: boolean;
  hasPendingRequest: boolean;
  inviteCode: string;
}

export interface OnlineFriendDto {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  isOnline: boolean;
  lastSeenAt?: string | null;
  relationship: 'MutualFollow' | 'DirectContact' | string;
}

export interface UserPresenceStatusDto {
  userId: string;
  isOnline: boolean;
  lastSeenAt?: string | null;
}

export interface SendMessageRequest {
  content: string;
  clientMessageId?: string;
  replyToMessageId?: string;
  mentionedUserIds?: string[];
  mentionAll?: boolean;
}

export interface CreateGroupConversationRequest {
  name: string;
  memberIds: string[];
  requireJoinApproval?: boolean;
  onlyAdminsCanSend?: boolean;
  isInviteLinkEnabled?: boolean;
}

export interface UpdateGroupSettingsRequest {
  name?: string | null;
  requireJoinApproval?: boolean | null;
  onlyAdminsCanSend?: boolean | null;
  isInviteLinkEnabled?: boolean | null;
}

export interface AddGroupMembersRequest {
  memberIds: string[];
}

export interface UpdateMemberRoleRequest {
  role: 'Member' | 'Admin' | string;
}

export interface UpdateNicknameRequest {
  nickname?: string | null;
}

export interface TransferOwnershipRequest {
  newOwnerUserId: string;
}

export interface LeaveGroupRequest {
  newOwnerUserId?: string | null;
}

export interface MuteConversationRequest {
  mutedUntil?: string | null;
}

export interface ReviewJoinRequestDto {
  status: 'Approved' | 'Rejected' | string;
}

export interface ToggleReactionRequest {
  emoji: string;
}

export interface CreatePollRequest {
  question: string;
  options: string[];
  allowMultipleChoices?: boolean;
  isAnonymous?: boolean;
  expiresAt?: string | null;
  clientMessageId?: string;
}

export interface VotePollRequest {
  optionIds: string[];
}

export interface EditMessageRequest {
  content: string;
}

export interface MarkReadRequest {
  messageId: string;
}

export interface TypingEventDto {
  conversationId: string;
  userId: string;
  username: string;
  isTyping: boolean;
}

export interface MessageDeliveryDto {
  messageId: string;
  conversationId: string;
  userId: string;
  deliveredAt: string;
}

export interface MessageReadDto {
  messageId: string;
  conversationId: string;
  userId: string;
  readAt: string;
}

export interface MessageDeletedDto {
  messageId: string;
  conversationId: string;
  deletedAt: string;
}

export interface UserPresenceDto {
  userId: string;
  isOnline: boolean;
  timestamp: string;
}

// ==========================================
// 6. NOTIFICATIONS
// ==========================================

export type NotificationType =
  | 'PostLiked'
  | 'CommentAdded'
  | 'NewFollower'
  | 'NewMessage'
  | 'GroupInvite'
  | 'FriendRequestReceived'
  | 'FriendRequestAccepted'
  | string;

export interface NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  content: string;
  relatedEntityId?: string | null;
  isRead: boolean;
  createdAt: string;
  readAt?: string | null;
}

export type AutoReplyAudience = 'All' | 'FriendsOnly' | 'StrangersOnly';

export interface AutoReplySettings {
  enableFirstMessageReply: boolean;
  firstMessageContent: string | null;
  enableOfflineReply: boolean;
  offlineMessageContent: string | null;
  offlineCooldownMinutes: number;
  audience: AutoReplyAudience;
}

export type AutoReplySettingsDto = AutoReplySettings;

export interface NotificationCountDto {
  unreadCount: number;
}

export interface NotificationReadEventDto {
  notificationId: string;
  isRead: boolean;
  readAt?: string | null;
}

// ==========================================
// 7. AUTH OTP & PASSWORD TYPES
// ==========================================

export type OtpPurpose = 'Register' | 'ForgotPassword';

export interface SendOtpRequest {
  email: string;
  purpose: OtpPurpose;
}

export interface SendOtpResponse {
  message?: string;
  devOtpHint?: string | null;
  expiresInMinutes?: number;
}

export interface VerifyOtpRequest {
  email: string;
  code: string;
  purpose: OtpPurpose;
}

export interface ForgotPasswordResetRequest {
  email: string;
  otpCode: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

// ==========================================
// 8. UNIFIED SEARCH TYPES
// ==========================================

export type SearchType = 'all' | 'posts' | 'users' | 'shorts' | 'conversations';
export type SearchSort = 'relevance' | 'recent';
export type SearchDateRange = 'all' | 'today' | 'week' | 'month';

export interface UserSearchDto {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  bio?: string | null;
  role: string;
  followersCount: number;
  friendCount?: number;
  isFollowing?: boolean;
  friendshipStatus?: FriendshipStatus;
  friendRequestId?: string | null;
}

export interface UnifiedSearchParams {
  q?: string;
  type?: SearchType;
  sort?: SearchSort;
  dateRange?: SearchDateRange;
  page?: number;
  pageSize?: number;
}

export interface UnifiedSearchResponse {
  users: PagedResult<UserSearchDto>;
  posts: PagedResult<PostDto>;
  shorts: PagedResult<PostDto>;
  conversations?: PagedResult<ConversationDto>;
}

export interface SearchSuggestionsResponse {
  users: UserSearchDto[];
  posts: PostDto[];
  conversations?: ConversationDto[];
}

export * from './call';
