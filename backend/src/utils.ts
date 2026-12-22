import { uuid } from '@sanity/uuid'
import type { Profile } from 'passport-google-oauth20'
import type { NewUser } from './sanity.ts'

// Sanity user object from OAuth user object
export const oauthToSanity = (oauthUser: Profile): NewUser => {
  const { sub, email, email_verified, picture, name, family_name, given_name } = oauthUser._json
  return {
    _type: 'user',
    givenName: given_name,
    familyName: family_name,
    name,
    email,
    isEmailVerified: email_verified,
    imageUrl: picture,
    provider: oauthUser.provider,
    providerId: sub,
  }
}

export const generateSlug = () => {
  return uuid().substring(0, 5)
}

// Read a required environment variable, failing at startup if it is missing
export const requireEnv = (name: string): string => {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing environment variable ${name}`)
  }
  return value
}

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error))
