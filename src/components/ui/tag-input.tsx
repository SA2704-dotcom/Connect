'use client'

import React, { useState, KeyboardEvent, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'

interface TagInputProps {
  tags: string[]
  setTags: (tags: string[]) => void
  placeholder?: string
}

export function TagInput({ tags, setTags, placeholder }: TagInputProps) {
  const [inputValue, setInputValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      const newTag = inputValue.trim()
      if (newTag && !tags.includes(newTag)) {
        setTags([...tags, newTag])
        setInputValue('')
      } else if (newTag && tags.includes(newTag)) {
        setInputValue('') // Clear if duplicate
      }
    } else if (e.key === 'Backspace' && inputValue === '') {
      e.preventDefault()
      if (tags.length > 0) {
        setTags(tags.slice(0, -1))
      }
    }
  }

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove))
    inputRef.current?.focus()
  }

  return (
    <div className="flex flex-wrap items-center gap-2 p-2 border rounded-md bg-white dark:bg-black/50 focus-within:ring-2 focus-within:ring-purple-500 focus-within:border-transparent transition-all shadow-sm border-gray-200 dark:border-gray-800">
      <AnimatePresence>
        {tags.map((tag) => (
          <motion.div
            key={tag}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8, width: 0, overflow: 'hidden' }}
            transition={{ duration: 0.15 }}
            className="flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 rounded-full text-sm font-medium whitespace-nowrap"
          >
            <span>{tag}</span>
            <button
              type="button"
              onClick={() => removeTag(tag)}
              className="ml-1 text-purple-500 hover:text-purple-700 dark:hover:text-purple-200 focus:outline-none"
            >
              <X className="w-3 h-3" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
      <input
        ref={inputRef}
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={tags.length === 0 ? placeholder : ''}
        className="flex-1 min-w-[120px] bg-transparent border-none focus:outline-none focus:ring-0 text-sm placeholder:text-gray-400 dark:text-white"
      />
    </div>
  )
}
