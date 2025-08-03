'use client'

import Image from 'next/image'
import { UserButton as ClerkUserButton, useUser } from '@clerk/nextjs'

interface UserButtonProps {
  afterSignOutUrl?: string
  showName?: boolean
  className?: string
}

export function UserButton({ 
  afterSignOutUrl = '/',
  showName = false,
  className 
}: UserButtonProps) {
  const { user } = useUser()

  if (!user) return null

  return (
    <div className={`flex items-center gap-3 ${className || ''}`}>
      {showName && (
        <div className="hidden sm:block">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {user.firstName || user.username || 'User'}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {user.primaryEmailAddress?.emailAddress}
          </p>
        </div>
      )}
      <ClerkUserButton 
        afterSignOutUrl={afterSignOutUrl}
        appearance={{
          elements: {
            avatarBox: 'w-10 h-10',
            userButtonPopoverCard: 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700',
            userButtonPopoverActions: 'bg-white dark:bg-gray-800',
          }
        }}
      />
    </div>
  )
}

export function UserProfile() {
  const { user, isLoaded } = useUser()

  if (!isLoaded) {
    return (
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse" />
        <div className="hidden sm:block space-y-1">
          <div className="w-20 h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
          <div className="w-32 h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        </div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="flex items-center gap-3">
      <Image
        src={user.imageUrl}
        alt={user.firstName || user.username || 'User'}
        width={40}
        height={40}
        className="w-10 h-10 rounded-full border-2 border-gray-200 dark:border-gray-700"
      />
      <div className="hidden sm:block">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user.username || 'User'}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {user.primaryEmailAddress?.emailAddress}
        </p>
      </div>
    </div>
  )
}