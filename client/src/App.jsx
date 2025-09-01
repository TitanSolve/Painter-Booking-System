import React, { useEffect, useState } from "react";
import Login from "./pages/Login.jsx";
import PainterDashboard from "./pages/PainterDashboard.jsx";
import CustomerDashboard from "./pages/CustomerDashboard.jsx";
import Navbar from "./components/Navbar.jsx";
import Scene from "./components/Scene.jsx";
function useSession(){const [session,setSession]=useState(()=>{try{return JSON.parse(localStorage.getItem("session")||"null")}catch{return null}});useEffect(()=>{if(session)localStorage.setItem("session",JSON.stringify(session))},[session]);function logout(){localStorage.removeItem("session");setSession(null)}return{session,setSession,logout}}
export default function App(){const {session,setSession,logout}=useSession();return(<div className="min-h-screen relative overflow-hidden"><Scene/><div className="relative z-10"><Navbar session={session} onLogout={logout}/><div className="max-w-6xl mx-auto px-4 py-8">{!session?<Login onLogin={setSession}/>:session.user.role==="painter"?<PainterDashboard session={session}/>:<CustomerDashboard session={session}/>}</div></div></div>);}