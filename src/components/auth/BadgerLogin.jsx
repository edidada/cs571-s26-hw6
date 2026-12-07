import { useContext, useRef, useState } from 'react';
import { Button, Form } from 'react-bootstrap';
import { useNavigate } from 'react-router';
import BadgerLoginStatusContext from '../contexts/BadgerLoginStatusContext';

export default function BadgerLogin() {
    const usernameRef = useRef();
    const pinRef = useRef();
    const [busy, setBusy] = useState(false);
    const [, setLoginStatus] = useContext(BadgerLoginStatusContext);
    const navigate = useNavigate();
    async function login(e) {
        e.preventDefault();
        const username = usernameRef.current.value;
        const pin = pinRef.current.value;
        if (!username || !pin) return alert("You must provide both a username and pin!");
        if (!/^\d{7}$/.test(pin)) return alert("Your pin is not a 7-digit number!");
        setBusy(true);
        try {
            const response = await fetch('https://cs571api.cs.wisc.edu/rest/s26/hw6/login', {
                method: 'POST', credentials: 'include',
                headers: { 'X-CS571-ID': window.CS571.getBadgerId(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, pin })
            });
            if (response.status === 401) return alert("Incorrect username or pin!");
            if (!response.ok) throw new Error('Login failed. Please try again.');
            const data = await response.json();
            alert("You have been successfully logged in!");
            setLoginStatus(data.user);
            navigate('/');
        } catch (error) { alert(error.message); }
        finally { setBusy(false); }
    }
    return <>
        <h1>Login</h1>
        <Form onSubmit={login}>
            <Form.Label htmlFor="login-username">Username</Form.Label>
            <Form.Control id="login-username" ref={usernameRef} />
            <Form.Label htmlFor="login-pin">PIN</Form.Label>
            <Form.Control id="login-pin" type="password" ref={pinRef} />
            <Button type="submit" disabled={busy}>Login</Button>
        </Form>
    </>;
}
