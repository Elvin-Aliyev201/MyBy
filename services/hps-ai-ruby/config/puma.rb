port ENV.fetch('PORT', 4567)
bind 'tcp://0.0.0.0:' + ENV.fetch('PORT', '4567')
threads 2, 8
environment ENV.fetch('RACK_ENV', 'production')
stdout_redirect nil, nil, true if ENV['RACK_ENV'] == 'production'
