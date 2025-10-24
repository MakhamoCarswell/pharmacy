import { FaRobot } from 'react-icons/fa'

const AI = () => {
  return (
   <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 p-6">
               <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-full mb-4">
                 <FaRobot className="text-3xl text-blue-500" />
               </div>
               <h3 className="text-lg font-medium text-gray-900 mb-1">AI Assistant</h3>
               <p className="text-sm text-gray-500 text-center max-w-md">
                 Get instant help from our AI assistant for your queries
               </p>
               <button 
                 className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                 onClick={() => console.log('Start AI chat')}
               >
                 Chat with AI
               </button>
             </div>
  )
}

export default AI