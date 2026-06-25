'use client';

import { useEffect, useState } from 'react';

interface StreamingTextProps {
  text: string;
  speed?: number; // milliseconds between characters
  className?: string;
}

export function StreamingText({
  text,
  speed = 5,
  className = '',
}: StreamingTextProps) {
  const [displayedText, setDisplayedText] = useState('');
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    if (!text) {
      setDisplayedText('');
      setIsComplete(false);
      return;
    }

    let currentIndex = 0;
    setDisplayedText('');
    setIsComplete(false);

    const interval = setInterval(() => {
      if (currentIndex < text.length) {
        setDisplayedText(text.slice(0, currentIndex + 1));
        currentIndex++;
      } else {
        setIsComplete(true);
        clearInterval(interval);
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed]);

  return (
    <div className={className}>
      <div className="whitespace-pre-wrap">{displayedText}</div>
      {!isComplete && <span className="inline-block w-2 h-5 ml-1 bg-blue-500 animate-pulse" />}
    </div>
  );
}
