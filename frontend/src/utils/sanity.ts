const serverOrigin = 'http://localhost:3000'

export const fetchUser = async () => {
	try {
		const response = await fetch(serverOrigin + '/auth/user', { credentials: 'include' })
		if (response.ok) {
			return await response.json()
		} else {
			console.log('User not authenticated')
		}
	} catch (err) {
		console.error('Error fetching user data', err)
	}
	return null
}

export const fetchMatches = async () => {
	try {
		const response = await fetch(serverOrigin + '/matches/', { credentials: 'include' })
		if (response.ok) {
			return await response.json()
		} else {
			console.log('No matches')
		}
	} catch (err) {
		console.error('Error fetching matches', err)
	}
	return null
}
