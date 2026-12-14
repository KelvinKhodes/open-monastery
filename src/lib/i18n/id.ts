export const id = {
	brand: 'OpenMonastery',
	login: {
		title: 'Masuk ke admin',
		description: 'Gunakan akun staf yang telah diberikan oleh pengelola.',
		email: 'Email',
		password: 'Kata sandi',
		submit: 'Masuk',
		genericError: 'Email atau kata sandi tidak sesuai.',
		unavailable: 'Layanan masuk belum tersedia. Silakan coba beberapa saat lagi.'
	},
	mfa: {
		title: 'Verifikasi keamanan',
		description: 'Gunakan aplikasi autentikator untuk melindungi akun staf.',
		enroll: 'Siapkan autentikator',
		enrollHelp: 'Pindai kode QR dengan aplikasi autentikator di ponsel Anda.',
		secretHelp: 'Jika tidak dapat memindai kode, masukkan kunci ini secara manual.',
		code: 'Kode verifikasi 6 digit',
		verify: 'Verifikasi dan lanjutkan',
		genericError: 'Kode tidak sesuai atau verifikasi gagal. Silakan coba lagi.',
		enrollError: 'Autentikator belum dapat disiapkan. Silakan coba lagi.',
		unavailable: 'Layanan verifikasi belum tersedia. Silakan coba beberapa saat lagi.'
	},
	admin: {
		title: 'Ruang kerja admin',
		home: 'Beranda admin',
		greeting: 'Selamat datang',
		overview: 'Kelola informasi vihara dengan aman dari ruang kerja ini.',
		role: {
			owner: 'Pengelola',
			editor: 'Editor'
		},
		roleTitle: 'Peran akun',
		secureSession: 'Verifikasi dua langkah aktif',
		secureSessionDetail: 'Autentikasi dua faktor telah diverifikasi untuk sesi ini.',
		nextStepsTitle: 'Ruang kerja',
		nextSteps: 'Menu pengelolaan konten akan tersedia pada tahap berikutnya.',
		signOut: 'Keluar',
		ownerOnly: 'Khusus pengelola'
	}
} as const;
