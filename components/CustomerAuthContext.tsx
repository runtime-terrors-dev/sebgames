'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface Customer {
  id: string;
  email: string;
  name: string;
  wallet: {
    id: string;
    balance: number;
  };
}

interface CustomerAuthContextType {
  customer: Customer | null;
  loading: boolean;
  logout: () => void;
  refreshCustomer: () => void;
}

const CustomerAuthContext = createContext<CustomerAuthContextType | undefined>(undefined);

export function CustomerAuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchCustomer = async () => {
    try {
      const response = await fetch('/api/customer/dashboard');
      if (response.ok) {
        const data = await response.json();
        setCustomer(data.user);
      } else {
        setCustomer(null);
      }
    } catch (error) {
      console.error('Error fetching customer data:', error);
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/customer/logout', { method: 'POST' });
      setCustomer(null);
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const refreshCustomer = () => {
    fetchCustomer();
  };

  useEffect(() => {
    fetchCustomer();
  }, []);

  return (
    <CustomerAuthContext.Provider value={{ customer, loading, logout, refreshCustomer }}>
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const context = useContext(CustomerAuthContext);
  if (context === undefined) {
    throw new Error('useCustomerAuth must be used within a CustomerAuthProvider');
  }
  return context;
}
