import { useContext, useEffect, useState } from 'react';
import BadgerLoginStatusContext from '../contexts/BadgerLoginStatusContext';

export default function BadgerLogout() {
    const [, setLoginStatus] = useContext(BadgerLoginStatusContext);
    const [status, setStatus] = useState('Logging out...');
    useEffect(() => {
        fetch('https://cs571api.cs.wisc.edu/rest/s26/hw6/logout', {
            method: 'POST', credentials: 'include',
            headers: { 'X-CS571-ID': window.CS571.getBadgerId() }
        }).then(response => {
            if (!response.ok) throw new Error('Logout failed. Please try again.');
            setLoginStatus(null);
            setStatus('You have been successfully logged out.');
        }).catch(error => setStatus(error.message));
    }, [setLoginStatus]);
    return <><h1>Logout</h1><p role="status">{status}</p></>;
}
