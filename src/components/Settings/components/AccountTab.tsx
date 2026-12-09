// src/components/Settings/components/AccountTab.tsx

import React, { useState } from 'react';
import { useAuth } from '../../../contexts/authContext';
import { FormGroup, FormLabel, FormInput } from '../../common/Form';

const AccountTab: React.FC = () => {
    const { user: authUser } = useAuth();
    const user = {
        username: authUser?.username ?? '',
        email: authUser?.email ?? '',
    };

    const [password, setPassword] = useState('');

    return (
        <div className="space-y-4">
            <div className="mb-7">
                <h3 className="text-lg font-semibold">Account Settings</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">Review your account details below.</p>
            </div>
            <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
                <div className='space-y-1'>
                    <FormLabel htmlFor="username">Username</FormLabel>
                    <p className="text-[11px] text-gray-400">Your unique handle on App</p>
                </div>
                <div>
                    <FormInput
                        type="text"
                        id="username"
                        value={user.username}
                        onChange={() => { }}
                        required
                        disabled
                    />
                </div>
            </FormGroup>
            <hr role="presentation" className="my-5 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>
            <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
                <div className='space-y-1'>
                    <FormLabel htmlFor="email">Email</FormLabel>
                    <p className="text-[11px] text-gray-400">The email address linked to your account</p>
                </div>
                <div>
                    <FormInput
                        type="text"
                        id="email"
                        value={user.email}
                        onChange={() => { }}
                        required
                        disabled
                    />
                </div>
            </FormGroup>
            <hr role="presentation" className="my-5 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>
            <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
                <div className='space-y-1'>
                    <FormLabel htmlFor="password">Password</FormLabel>
                    <p className="text-[11px] text-gray-400">Your account password</p>
                </div>
                <div>
                    <FormInput
                        type="password"
                        id="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        disabled
                    />
                </div>
            </FormGroup>
        </div>
    );
};

export default AccountTab;
