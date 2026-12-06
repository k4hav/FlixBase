import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X } from 'lucide-react';

export default function SearchBar({ value, onChange, onClear, placeholder = 'Titles, genres, languages' }) {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);
  return (
    <div className="relative">
      <motion.div
        animate={{ boxShadow: focused ? '0 0 0 3px rgba(255,255,255,0.14)' : '0 0 0 0 rgba(255,255,255,0)' }}
        className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl"
        style={{ background: 'rgba(255,255,255,0.08)', border: focused ? '1px solid rgba(255,255,255,0.3)' : '1px solid rgba(255,255,255,0.1)' }}
      >
        <motion.div animate={{ color: focused ? '#f5f5f7' : '#8e8e93' }} transition={{ duration: 0.15 }}>
          <Search size={16} />
        </motion.div>
        <input ref={inputRef} type="text" value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          placeholder={placeholder}
          className="flex-1 bg-transparent text-sm search-input"
          style={{ color: '#f5f5f5', fontFamily: 'Inter, sans-serif' }}
        />
        <AnimatePresence>
          {value && (
            <motion.button initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }}
              onClick={() => { onClear(); inputRef.current?.focus(); }}
              className="transition-colors" style={{ color: '#808080' }}
              onMouseEnter={e => e.target.style.color='#f5f5f5'}
              onMouseLeave={e => e.target.style.color='#808080'}
            >
              <X size={14} />
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
