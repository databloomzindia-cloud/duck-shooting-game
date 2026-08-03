import { useRef, useEffect, useState } from 'react'
import './index.css'

const App = () => {
  const canvasRef = useRef(null)
  const [gameState, setGameState] = useState('start') // 'start', 'playing', 'paused', 'gameOver'
  const [score, setScore] = useState(0)
  const [gameOverMessage, setGameOverMessage] = useState('')
  const gameStateRef = useRef({
    ducks: [],
    score: 0,
    gameActive: false,
    startTime: 0,
  })

  const Duck = {
    create: (id, isGolden = false) => ({
      id,
      x: Math.random() * (window.innerWidth - 60) + 30,
      y: Math.random() * (window.innerHeight - 100) + 50,
      width: 60,
      height: 50,
      isGolden,
      isVisible: true,
      visibleTime: 0,
      hideTime: 0,
      showDuration: isGolden ? 1000 : 2000,
      hideDuration: isGolden ? 2000 : 1500,
      hit: false,
    }),

    draw: (ctx, duck) => {
      if (!duck.isVisible || duck.hit) return

      const w = duck.width
      const h = duck.height
      const bodyColor = duck.isGolden ? '#FFD700' : '#D2A24C'
      const bodyShade = duck.isGolden ? '#E6B800' : '#B5822E'
      const headColor = duck.isGolden ? '#FFE55C' : '#3E7C4A'
      const wingColor = duck.isGolden ? '#F4C430' : '#8B5A2B'
      const beakColor = duck.isGolden ? '#FF8C00' : '#F4A100'

      ctx.save()
      ctx.translate(duck.x + w / 2, duck.y + h / 2)

      // Tail feather (back of the body)
      ctx.fillStyle = bodyShade
      ctx.beginPath()
      ctx.moveTo(-w * 0.42, h * 0.05)
      ctx.quadraticCurveTo(-w * 0.62, -h * 0.18, -w * 0.5, -h * 0.3)
      ctx.quadraticCurveTo(-w * 0.5, -h * 0.05, -w * 0.3, h * 0.12)
      ctx.closePath()
      ctx.fill()

      // Body (rounded, elongated like a floating duck)
      ctx.fillStyle = bodyColor
      ctx.beginPath()
      ctx.ellipse(-w * 0.02, h * 0.12, w * 0.42, h * 0.34, 0, 0, Math.PI * 2)
      ctx.fill()

      // Wing detail on the body
      ctx.strokeStyle = bodyShade
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(-w * 0.28, -h * 0.02)
      ctx.quadraticCurveTo(w * 0.02, h * 0.1, -w * 0.1, h * 0.32)
      ctx.stroke()
      ctx.fillStyle = wingColor
      ctx.beginPath()
      ctx.ellipse(-w * 0.02, h * 0.12, w * 0.22, h * 0.16, -0.2, 0, Math.PI * 2)
      ctx.fill()

      // Neck + head (offset up and to the right, like a duck looking forward)
      ctx.fillStyle = headColor
      ctx.beginPath()
      ctx.ellipse(w * 0.28, -h * 0.22, w * 0.22, h * 0.22, 0, 0, Math.PI * 2)
      ctx.fill()

      // Eye
      ctx.fillStyle = 'white'
      ctx.beginPath()
      ctx.arc(w * 0.34, -h * 0.26, 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'black'
      ctx.beginPath()
      ctx.arc(w * 0.36, -h * 0.26, 2, 0, Math.PI * 2)
      ctx.fill()

      // Bill (upper + lower mandible, flat duck-bill shape)
      ctx.fillStyle = beakColor
      ctx.beginPath()
      ctx.moveTo(w * 0.44, -h * 0.24)
      ctx.quadraticCurveTo(w * 0.66, -h * 0.24, w * 0.66, -h * 0.16)
      ctx.quadraticCurveTo(w * 0.66, -h * 0.1, w * 0.44, -h * 0.12)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(w * 0.46, -h * 0.18)
      ctx.lineTo(w * 0.62, -h * 0.18)
      ctx.stroke()
      // Nostril
      ctx.fillStyle = 'rgba(0,0,0,0.35)'
      ctx.beginPath()
      ctx.arc(w * 0.52, -h * 0.2, 0.8, 0, Math.PI * 2)
      ctx.fill()

      if (duck.isGolden) {
        // Sparkle / shine effect for the golden duck
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'
        ctx.beginPath()
        ctx.ellipse(-w * 0.12, h * 0.02, w * 0.08, h * 0.06, 0, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.restore()
    },

    update: (duck, deltaTime) => {
      if (duck.hit) return

      if (duck.isVisible) {
        duck.visibleTime += deltaTime
        if (duck.visibleTime >= duck.showDuration) {
          duck.isVisible = false
          duck.visibleTime = 0
          duck.hideTime = 0
        }
      } else {
        duck.hideTime += deltaTime
        if (duck.hideTime >= duck.hideDuration) {
          duck.isVisible = true
          duck.hideTime = 0
          duck.visibleTime = 0
          // Reposition
          duck.x = Math.random() * (window.innerWidth - duck.width) + 30
          duck.y = Math.random() * (window.innerHeight - 200) + 50
        }
      }
    },
  }

  const initGame = () => {
    gameStateRef.current = {
      ducks: [],
      score: 0,
      gameActive: true,
      startTime: Date.now(),
    }

    // Spawn initial ducks
    const initialDucks = []
    for (let i = 0; i < 3; i++) {
      initialDucks.push(Duck.create(i, false))
    }
    // Add one golden duck
    initialDucks.push(Duck.create('golden', true))

    gameStateRef.current.ducks = initialDucks
    setScore(0)
    setGameState('playing')
  }

  const handleShoot = (e) => {
    if (gameState !== 'playing') return

    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const ducks = gameStateRef.current.ducks
    for (const duck of ducks) {
      if (!duck.isVisible || duck.hit) continue

      const dx = x - (duck.x + duck.width / 2)
      const dy = y - (duck.y + duck.height / 2)
      const distance = Math.sqrt(dx * dx + dy * dy)

      if (distance < Math.max(duck.width, duck.height) / 2 + 10) {
        duck.hit = true

        if (duck.isGolden) {
          // Game Over
          setGameState('gameOver')
          setGameOverMessage('💥 GAME OVER! You shot a golden duck!')
          gameStateRef.current.gameActive = false
        } else {
          // Score
          const newScore = gameStateRef.current.score + 10
          gameStateRef.current.score = newScore
          setScore(newScore)

          // Remove hit duck and spawn new one
          setTimeout(() => {
            duck.hit = false
            duck.isVisible = true
            duck.visibleTime = 0
            duck.hideTime = 0
            duck.x = Math.random() * (window.innerWidth - duck.width) + 30
            duck.y = Math.random() * (window.innerHeight - 200) + 50
          }, 500)
        }
        break
      }
    }
  }

  const handlePause = () => {
    if (gameState !== 'playing') return
    gameStateRef.current.gameActive = false
    setGameState('paused')
  }

  const handleResume = () => {
    if (gameState !== 'paused') return
    setGameState('playing')
  }

  const handleQuit = () => {
    gameStateRef.current.gameActive = false
    setScore(0)
    setGameState('start')
  }

  const gameLoop = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Clear canvas
    ctx.fillStyle = 'rgba(135, 206, 235, 0.8)'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Draw gradient background
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height)
    gradient.addColorStop(0, '#87CEEB')
    gradient.addColorStop(0.5, '#E0F6FF')
    gradient.addColorStop(1, '#90EE90')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Draw ducks
    const ducks = gameStateRef.current.ducks
    const now = Date.now()
    const deltaTime = now - (gameStateRef.current.lastTime || now)
    gameStateRef.current.lastTime = now

    for (const duck of ducks) {
      Duck.update(duck, deltaTime)
      Duck.draw(ctx, duck)
    }

    if (gameStateRef.current.gameActive) {
      requestAnimationFrame(gameLoop)
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // Set canvas size
    const handleResize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (gameState === 'playing') handlePause()
        else if (gameState === 'paused') handleResume()
      }
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    window.addEventListener('keydown', handleKeyDown)
    canvas.addEventListener('click', handleShoot)

    if (gameState === 'playing') {
      gameStateRef.current.gameActive = true
      // Reset timing so resuming from pause doesn't cause a huge deltaTime jump
      gameStateRef.current.lastTime = Date.now()
      gameLoop()
    }

    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('keydown', handleKeyDown)
      canvas.removeEventListener('click', handleShoot)
    }
  }, [gameState])

  return (
    <div className="game-container">
      <canvas ref={canvasRef} />

      {gameState === 'start' && (
        <div className="start-screen">
          <div className="start-content">
            <div className="start-title">🦆 Duck Shooting Game</div>
            <div className="duck-emoji">🦆</div>
            <div className="start-instructions">
              <p>Click to shoot ducks and earn points!</p>
              <p>🦆 Regular Duck = +10 points</p>
              <p>🏆 Golden Duck = GAME OVER!</p>
              <p>Ducks will appear and hide randomly.</p>
              <p>Shoot them when they show!</p>
            </div>
            <button className="play-button" onClick={initGame}>
              Play Game
            </button>
          </div>
        </div>
      )}

      {(gameState === 'playing' || gameState === 'paused') && (
        <div className="ui-overlay">
          <div className="score-display">Score: {score}</div>
          <div className="game-controls">
            <button className="control-button" onClick={handlePause} disabled={gameState === 'paused'}>
              ⏸ Pause
            </button>
            <button className="control-button" onClick={handleQuit}>
              ⏹ Stop
            </button>
          </div>
        </div>
      )}

      {gameState === 'paused' && (
        <div className="pause-overlay">
          <div className="pause-content">
            <div className="pause-title">⏸ Paused</div>
            <div className="pause-score">Score: {score}</div>
            <button className="restart-button" onClick={handleResume}>
              Resume
            </button>
            <button className="quit-button" onClick={handleQuit}>
              Quit to Menu
            </button>
          </div>
        </div>
      )}

      {gameState === 'gameOver' && (
        <div className="game-over-overlay">
          <div className="game-over-content">
            <div className="game-over-title">{gameOverMessage}</div>
            <div className="final-score">Final Score: {score}</div>
            <button className="restart-button" onClick={initGame}>
              Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
