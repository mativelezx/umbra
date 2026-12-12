'use client';
import { createContext } from 'react';

export const GuidePage = createContext<((page: number) => void) | null>(null);
