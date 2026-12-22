const path = require('node:path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
const city = path.resolve(__dirname, '../../packages/tenochtitlan')
config.watchFolders = [city]
config.resolver.assetExts.push('html')
// tsconfig's paths also point at type packages, so Metro has its own rule for
// the shared city. The website's node_modules sit above it: take the app's.
config.resolver.resolveRequest = (context, name, platform) =>
	context.resolveRequest(
		context.originModulePath.startsWith(city) && !name.startsWith('.')
			? { ...context, originModulePath: path.join(__dirname, 'index.ts') }
			: context,
		name.startsWith('@city/') ? path.join(city, name.slice(6)) : name,
		platform,
	)

module.exports = config
