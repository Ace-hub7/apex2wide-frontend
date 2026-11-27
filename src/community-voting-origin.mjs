const communityVotingHosts = new Set([
  'https://apex2wide.com',
  'https://apex2wide-staging.netlify.app',
]);

export function isCommunityVotingHost(origin) {
  return communityVotingHosts.has(origin);
}

export function communityVotingEnabled(origin, configuredOrigin) {
  return isCommunityVotingHost(origin) && origin === configuredOrigin;
}
