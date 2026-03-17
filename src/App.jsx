import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import PlayerAuctionApp from './components/PlayerAuctionApp'
function App() {
  const [count, setCount] = useState(0)

  return (
    <>
     <PlayerAuctionApp></PlayerAuctionApp>
    </>
  )
}

export default App
