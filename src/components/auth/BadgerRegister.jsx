import { useContext, useState } from 'react';
import { Button, Form } from 'react-bootstrap';
import { useNavigate } from 'react-router';
import BadgerLoginStatusContext from '../contexts/BadgerLoginStatusContext';

export default function BadgerRegister() {
    const [username, setUsername] = useState('');
    const [pin, setPin] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [busy, setBusy] = useState(false);
    const [, setLoginStatus] = useContext(BadgerLoginStatusContext);
    const navigate = useNavigate();
    async function register(e) {
        e.preventDefault();
        if (!username || !pin) return alert("You must provide both a username and pin!");
        if (!/^\d{7}$/.test(pin) || !/^\d{7}$/.test(confirmation)) return alert("Your pin must be a 7-digit number!");
        if (pin !== confirmation) return alert("Your pins do not match!");
        setBusy(true);
        try {
            const response = await fetch('https://cs571api.cs.wisc.edu/rest/s26/hw6/register', {
                method: 'POST', credentials: 'include',
                headers: { 'X-CS571-ID': window.CS571.getBadgerId(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, pin })
            });
            if (response.status === 409) return alert("That username has already been taken!");
            if (!response.ok) throw new Error('Registration failed. Please try again.');
            const data = await response.json();
            alert("You have successfully registered!");
            setLoginStatus(data.user);
            navigate('/');
        } catch (error) { alert(error.message); }
        finally { setBusy(false); }
    }
    return <>
        <h1>Register</h1>
        <Form onSubmit={register}>
            <Form.Label htmlFor="register-username">Username</Form.Label>
            <Form.Control id="register-username" value={username} onChange={e => setUsername(e.target.value)} />
            <Form.Label htmlFor="register-pin">PIN</Form.Label>
            <Form.Control id="register-pin" type="password" value={pin} onChange={e => setPin(e.target.value)} />
            <Form.Label htmlFor="register-confirmation">Repeat PIN</Form.Label>
            <Form.Control id="register-confirmation" type="password" value={confirmation} onChange={e => setConfirmation(e.target.value)} />
            <Button type="submit" disabled={busy}>Register</Button>
        </Form>
    </>;
}
