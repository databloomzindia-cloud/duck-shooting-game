import { useRef, useEffect, useState } from 'react'
import './index.css'

const App = () => {
  const canvasRef = useRef(null)
  const [gameState, setGameState] = useState('start') // 'start', 'playing', 'gameOver'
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

      ctx.save()
      ctx.translate(duck.x + duck.width / 2, duck.y + duck.height / 2)

      if (duck.isGolden) {
        // Draw golden duck
        ctx.fillStyle = '#FFD700'
        ctx.beginPath()
        ctx.ellipse(0, 0, duck.width / 2, duck.height / 2, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#FFA500'
        ctx.lineWidth = 2
        ctx.stroke()

        // Draw shine effect
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'
        ctx.beginPath()
        ctx.ellipse(-duck.width / 6, -duck.height / 6, duck.width / 8, duck.height / 8, 0, 0, Math.PI * 2)
        ctx.fill()
      } else {
        // Draw regular duck (brown)
        ctx.fillStyle = '#8B4513'
        ctx.beginPath()
        ctx.ellipse(0, 0, duck.width / 2, duck.height / 2, 0, 0, Math.PI * 2)
        ctx.fill()

        // Draw head
        ctx.fillStyle = '#654321'
        ctx.beginPath()
        ctx.arc(duck.width / 6, -duck.height / 6, duck.width / 8, 0, Math.PI * 2)
        ctx.fill()

        // Draw eye
        ctx.fillStyle = 'white'
        ctx.beginPath()
        ctx.arc(duck.width / 4, -duck.height / 6, 3, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = 'black'
        ctx.beginPath()
        ctx.arc(duck.width / 4, -duck.height / 6, 1.5, 0, Math.PI * 2)
        ctx.fill()

        // Draw beak
        ctx.fillStyle = '#FF8C00'
        ctx.beginPath()
        ctx.moveTo(duck.width / 3, -duck.height / 6)
        ctx.lineTo(duck.width / 2.5, -duck.height / 6 - 2)
        ctx.lineTo(duck.width / 3, -duck.height / 6 + 2)
        ctx.closePath()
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

    handleResize()
    window.addEventListener('resize', handleResize)
    canvas.addEventListener('click', handleShoot)

    if (gameState === 'playing') {
      gameStateRef.current.gameActive = true
      gameLoop()
    }

    return () => {
      window.removeEventListener('resize', handleResize)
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

      {gameState === 'playing' && (
        <div className="ui-overlay">
          <div className="score-display">Score: {score}</div>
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
