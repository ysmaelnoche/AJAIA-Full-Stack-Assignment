'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import type { User } from '@/lib/types';

interface UserSwitcherProps {
  users: User[];
  currentUser: User;
  onSwitch: (user: User) => void;
}

export default function UserSwitcher({ users, currentUser, onSwitch }: UserSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="user-switcher" ref={dropdownRef}>
      <button
        className="user-switcher-trigger"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span
          className="avatar-dot large"
          style={{ background: currentUser.avatar_color }}
        />
        <span className="user-name">{currentUser.name}</span>
        <ChevronDown size={16} className={isOpen ? 'rotate' : ''} />
      </button>

      {isOpen && (
        <div className="user-dropdown" role="listbox">
          <div className="dropdown-label">Switch user (mock auth)</div>
          {users.map((user) => (
            <button
              key={user.id}
              className={`user-option ${user.id === currentUser.id ? 'active' : ''}`}
              onClick={() => {
                onSwitch(user);
                setIsOpen(false);
              }}
              role="option"
              aria-selected={user.id === currentUser.id}
            >
              <span
                className="avatar-dot"
                style={{ background: user.avatar_color }}
              />
              <div className="user-option-info">
                <span className="user-option-name">{user.name}</span>
                <span className="user-option-email">{user.email}</span>
              </div>
              {user.id === currentUser.id && <Check size={16} className="check" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
