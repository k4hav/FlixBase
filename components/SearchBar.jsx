import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X } from 'lucide-react';

export default function SearchBar({ value, onChange, onClear, placeholder = 'Titles, genres, languages' }) {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);
  return (
    <div className="relative">
      <motion.div
        animate={{ boxShadow: focused ? '0 0 0 1.5px rgba(229,9,20,0.3), 0 4px 20px rgba(0,0,0,0.3)' : '0 0 0 1px rgba(255,255,255,0.07)' }}
        className="flex items-center gap-2.5 px-4 py-2.5 rounded"
        style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.35)' }}
      >
        <motion.div animate={{ color: focused ? '#e50914' : '#808080' }} transition={{ duration: 0.15 }}>
          <Search size={16} />
        </motion.div>
        <input ref={inputRef} type="text" value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          placeholder={placeholder}
          className="flex-1 bg-transparent outline-none text-sm"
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
      <motion.div animate={{ scaleX: focused ? 1 : 0, opacity: focused ? 1 : 0 }}
        transition={{ duration: 0.25 }}
        className="absolute bottom-0 left-4 right-4 h-px origin-left pointer-events-none"
        style={{ background: 'linear-gradient(90deg, #e50914, #ff4d55, #e50914)' }}
      />
    </div>
  );
}
