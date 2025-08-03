'use client'

interface StatusIndicatorProps {
  status: 'idle' | 'loading' | 'success' | 'error' | 'timeout' | 'disabled'
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  className?: string
}

const statusConfig = {
  idle: {
    color: 'text-gray-400',
    bgColor: 'bg-gray-400',
    text: 'Ready',
    icon: '⚪',
  },
  loading: {
    color: 'text-blue-500',
    bgColor: 'bg-blue-500',
    text: 'Loading',
    icon: '🔄',
  },
  success: {
    color: 'text-green-500',
    bgColor: 'bg-green-500',
    text: 'Success',
    icon: '✅',
  },
  error: {
    color: 'text-red-500',
    bgColor: 'bg-red-500',
    text: 'Error',
    icon: '❌',
  },
  timeout: {
    color: 'text-orange-500',
    bgColor: 'bg-orange-500',
    text: 'Timeout',
    icon: '⏰',
  },
  disabled: {
    color: 'text-gray-300',
    bgColor: 'bg-gray-300',
    text: 'Disabled',
    icon: '⚪',
  },
}

const sizeConfig = {
  sm: {
    dot: 'w-2 h-2',
    text: 'text-xs',
    icon: 'text-sm',
  },
  md: {
    dot: 'w-3 h-3',
    text: 'text-sm',
    icon: 'text-base',
  },
  lg: {
    dot: 'w-4 h-4',
    text: 'text-base',
    icon: 'text-lg',
  },
}

export function StatusIndicator({
  status,
  size = 'md',
  showText = false,
  className = ''
}: StatusIndicatorProps) {
  const config = statusConfig[status]
  const sizes = sizeConfig[size]

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Animated Dot */}
      <div className="relative">
        <div
          className={`
            ${sizes.dot} ${config.bgColor} rounded-full
            ${status === 'loading' ? 'animate-pulse' : ''}
          `}
        />
        {status === 'loading' && (
          <div
            className={`
              absolute inset-0 ${config.bgColor} rounded-full 
              animate-ping opacity-75
            `}
          />
        )}
      </div>

      {/* Text Label */}
      {showText && (
        <span className={`${config.color} ${sizes.text} font-medium`}>
          {config.text}
        </span>
      )}
    </div>
  )
}

export function StatusBadge({
  status,
  size = 'md',
  className = ''
}: Omit<StatusIndicatorProps, 'showText'>) {
  const config = statusConfig[status]
  const sizes = sizeConfig[size]

  return (
    <span
      className={`
        inline-flex items-center gap-1 px-2 py-1 rounded-full
        ${config.color} bg-opacity-10 ${config.bgColor.replace('bg-', 'bg-opacity-10 bg-')}
        ${sizes.text} font-medium
        ${className}
      `}
    >
      <span className={sizes.icon}>{config.icon}</span>
      {config.text}
    </span>
  )
}

export function StatusIcon({
  status,
  size = 'md',
  className = ''
}: Omit<StatusIndicatorProps, 'showText'>) {
  const config = statusConfig[status]
  const sizes = sizeConfig[size]

  if (status === 'loading') {
    return (
      <div className={`${className} ${config.color}`}>
        <svg
          className={`animate-spin ${sizes.icon === 'text-sm' ? 'w-4 h-4' : sizes.icon === 'text-base' ? 'w-5 h-5' : 'w-6 h-6'}`}
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      </div>
    )
  }

  if (status === 'success') {
    return (
      <div className={`${className} ${config.color}`}>
        <svg
          className={sizes.icon === 'text-sm' ? 'w-4 h-4' : sizes.icon === 'text-base' ? 'w-5 h-5' : 'w-6 h-6'}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className={`${className} ${config.color}`}>
        <svg
          className={sizes.icon === 'text-sm' ? 'w-4 h-4' : sizes.icon === 'text-base' ? 'w-5 h-5' : 'w-6 h-6'}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    )
  }

  if (status === 'timeout') {
    return (
      <div className={`${className} ${config.color}`}>
        <svg
          className={sizes.icon === 'text-sm' ? 'w-4 h-4' : sizes.icon === 'text-base' ? 'w-5 h-5' : 'w-6 h-6'}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    )
  }

  // Fallback for idle and disabled
  return (
    <div className={`${className} ${config.color}`}>
      <div className={`${sizes.dot} ${config.bgColor} rounded-full`} />
    </div>
  )
}

export default StatusIndicator