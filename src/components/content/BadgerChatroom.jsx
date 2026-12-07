import { useContext, useEffect, useState } from "react";
import { Alert, Button, Col, Form, Pagination, Row } from "react-bootstrap";
import BadgerLoginStatusContext from "../contexts/BadgerLoginStatusContext";
import BadgerMessage from "./BadgerMessage";

const endpoint = 'https://cs571api.cs.wisc.edu/rest/s26/hw6/messages';
export default function BadgerChatroom(props) {
    const [messages, setMessages] = useState([]);
    // Keep the page with its room so switching rooms immediately requests page one.
    const [selection, setSelection] = useState({ room: props.name, page: 1 });
    const page = selection.room === props.name ? selection.page : 1;
    const [revision, setRevision] = useState(0);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [loginStatus] = useContext(BadgerLoginStatusContext);
    useEffect(() => {
        const controller = new AbortController();
        setMessages([]);
        setError('');
        fetch(`${endpoint}?chatroom=${encodeURIComponent(props.name)}&page=${page}`, {
            headers: { 'X-CS571-ID': window.CS571.getBadgerId() }, signal: controller.signal
        }).then(response => {
            if (!response.ok) throw new Error('Unable to load messages.');
            return response.json();
        }).then(data => setMessages(data.messages)).catch(error => {
            if (error.name !== 'AbortError') setError(error.message);
        });
        return () => controller.abort();
    }, [props.name, page, revision]);
    function refreshLatest() {
        setSelection({ room: props.name, page: 1 });
        setRevision(value => value + 1);
    }
    async function createPost(e) {
        e.preventDefault();
        if (!title || !content) return alert('You must provide both a title and content!');
        setBusy(true);
        try {
            const response = await fetch(`${endpoint}?chatroom=${encodeURIComponent(props.name)}`, {
                method: 'POST', credentials: 'include',
                headers: { 'X-CS571-ID': window.CS571.getBadgerId(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, content })
            });
            if (!response.ok) throw new Error('Unable to create post. Please try again.');
            alert('Successfully posted!');
            setTitle(''); setContent(''); refreshLatest();
        } catch (error) { alert(error.message); }
        finally { setBusy(false); }
    }
    async function deletePost(id) {
        setBusy(true);
        try {
            const response = await fetch(`${endpoint}?id=${encodeURIComponent(id)}`, {
                method: 'DELETE', credentials: 'include',
                headers: { 'X-CS571-ID': window.CS571.getBadgerId() }
            });
            if (!response.ok) throw new Error('Unable to delete post. Please try again.');
            alert('Successfully deleted the post!');
            refreshLatest();
        } catch (error) { alert(error.message); }
        finally { setBusy(false); }
    }
    return <>
        <h1>{props.name} Chatroom</h1>
        {loginStatus ? <Form onSubmit={createPost}>
            <Form.Label htmlFor="post-title">Post Title</Form.Label>
            <Form.Control id="post-title" value={title} onChange={e => setTitle(e.target.value)} />
            <Form.Label htmlFor="post-content">Post Content</Form.Label>
            <Form.Control id="post-content" as="textarea" value={content} onChange={e => setContent(e.target.value)} />
            <Button type="submit" disabled={busy}>Create Post</Button>
        </Form> : <p>You must be logged in to post!</p>}
        <hr />
        {error && <Alert variant="danger">{error}</Alert>}
        {messages.length ? <Row>{messages.map(message => <Col xs={12} md={6} lg={4} xl={3} key={message.id}>
            <BadgerMessage {...message} canDelete={Boolean(loginStatus && loginStatus.username.toLowerCase() === message.poster.toLowerCase())} onDelete={() => deletePost(message.id)} busy={busy} />
        </Col>)}</Row> : <p>There are no messages on  this page yet.</p>}
        <Pagination>{[1, 2, 3, 4].map(number => <Pagination.Item key={number} active={page === number} onClick={() => setSelection({ room: props.name, page: number })}>{number}</Pagination.Item>)}</Pagination>
    </>;
}
