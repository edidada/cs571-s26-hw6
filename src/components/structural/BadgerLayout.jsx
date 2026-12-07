import React, { useEffect, useState } from "react";
import { Container, Nav, Navbar, NavDropdown } from "react-bootstrap";
import { Link, Outlet } from "react-router";

import crest from '../../assets/uw-crest.svg'
import BadgerLoginStatusContext from "../contexts/BadgerLoginStatusContext";

function BadgerLayout(props) {

    // TODO @ Step 6:
    // You'll probably want to see if there is an existing
    // user in sessionStorage first. If so, that should
    // be your initial loginStatus state.
    const [loginStatus, setLoginStatus] = useState(() => {
        try { return JSON.parse(sessionStorage.getItem("badgerchat-user")) ?? null; }
        catch { return null; }
    })
    useEffect(() => {
        if (loginStatus) sessionStorage.setItem("badgerchat-user", JSON.stringify(loginStatus));
        else sessionStorage.removeItem("badgerchat-user");
    }, [loginStatus]);

    return (
        <div>
            <Navbar bg="dark" variant="dark" expand="md">
                <Container>
                    <Navbar.Brand as={Link} to="/">
                        <img
                            alt="BadgerChat Logo"
                            src={crest}
                            width="30"
                            height="30"
                            className="d-inline-block align-top"
                        />{' '}
                        BadgerChat
                    </Navbar.Brand>
                    <Navbar.Toggle aria-controls="chat-navigation" />
                    <Navbar.Collapse id="chat-navigation">
                    <Nav className="me-auto">
                        <Nav.Link as={Link} to="/">Home</Nav.Link>
                        {loginStatus ? <Nav.Link as={Link} to="/logout">Logout</Nav.Link> : <>
                            <Nav.Link as={Link} to="/login">Login</Nav.Link>
                            <Nav.Link as={Link} to="/register">Register</Nav.Link>
                        </>}
                        <NavDropdown title="Chatrooms">
                            {
                                props.chatrooms.map(room => <NavDropdown.Item key={room} as={Link} to={`/chatrooms/${encodeURIComponent(room)}`}>{room}</NavDropdown.Item>)
                            }
                        </NavDropdown>
                    </Nav>
                    </Navbar.Collapse>
                </Container>
            </Navbar>
            <div style={{ margin: "1rem" }}>
                <BadgerLoginStatusContext.Provider value={[loginStatus, setLoginStatus]}>
                    <Outlet />
                </BadgerLoginStatusContext.Provider>
            </div>
        </div>
    );
}

export default BadgerLayout;